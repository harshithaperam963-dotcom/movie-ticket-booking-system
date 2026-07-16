'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { CreditCard, Lock, ArrowLeft, Loader2, CheckCircle2 } from 'lucide-react';
import { formatCurrency, formatDate, generatePaymentId } from '@/lib/helpers';
import { toast } from 'sonner';

interface BookingState {
  tmdbMovieId: number;
  movieTitle: string;
  moviePosterUrl: string;
  movieGenre: string;
  theatreName: string;
  screenNumber: number;
  showDate: string;
  showTime: string;
  pricePerSeat: number;
  selectedSeats: string[];
  totalAmount: number;
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, profile } = useAuth();

  const [bookingState, setBookingState] = useState<BookingState | null>(null);
  const [processing, setProcessing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    cardNumber: '4242 4242 4242 4242',
    cardName: '',
    expiry: '12/28',
    cvv: '123',
  });

  useEffect(() => {
    const stateStr = sessionStorage.getItem('bookingState');
    if (stateStr) {
      const parsed = JSON.parse(stateStr) as BookingState;
      setBookingState(parsed);
      if (profile) {
        setFormData((prev) => ({
          ...prev,
          name: profile.full_name || '',
          email: user?.email || '',
          phone: profile.phone || '',
        }));
      }
    } else {
      toast.error('No booking in progress');
      router.push('/movies');
    }
  }, [router, profile, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast.error('Please sign in to complete your booking');
      router.push('/login');
      return;
    }

    if (!bookingState) return;

    if (!formData.name.trim() || !formData.email.trim() || !formData.phone.trim()) {
      toast.error('Please fill in all customer details');
      return;
    }

    setProcessing(true);

    try {
      const paymentId = generatePaymentId();

      // 1. Save booking with TMDB movie info (no show_id needed)
      const { data: booking, error: bookingError } = await supabase
        .from('bookings')
        .insert({
          user_id: user.id,
          show_id: null,
          tmdb_movie_id: bookingState.tmdbMovieId,
          movie_title: bookingState.movieTitle,
          movie_poster_url: bookingState.moviePosterUrl,
          movie_genre: bookingState.movieGenre,
          theatre_name: bookingState.theatreName,
          screen_number: bookingState.screenNumber,
          show_date: bookingState.showDate,
          show_time: bookingState.showTime,
          price_per_seat: bookingState.pricePerSeat,
          customer_name: formData.name,
          customer_email: formData.email,
          customer_phone: formData.phone,
          seat_numbers: bookingState.selectedSeats,
          total_amount: bookingState.totalAmount,
          status: 'confirmed',
        })
        .select()
        .single();

      if (bookingError) throw bookingError;

      // 2. Save payment
      const { error: paymentError } = await supabase
        .from('payments')
        .insert({
          booking_id: booking.id,
          payment_id: paymentId,
          amount: bookingState.totalAmount,
          method: 'card',
          status: 'success',
        });

      if (paymentError) throw paymentError;

      // 3. Create email log (queued) - simulates pushing to BullMQ queue
      const { error: emailLogError } = await supabase
        .from('email_logs')
        .insert({
          booking_id: booking.id,
          recipient_email: formData.email,
          status: 'queued',
          attempts: 0,
        });

      if (emailLogError) throw emailLogError;

      // 4. Simulate async email worker processing (non-blocking)
      simulateEmailWorker(booking.id, formData.email);

      // 5. Return immediately - booking confirmed
      sessionStorage.removeItem('bookingState');
      sessionStorage.removeItem('selectedShow');
      toast.success('Booking confirmed! Confirmation email is being sent.');
      router.push(`/success?id=${booking.id}`);
    } catch (err) {
      console.error('Booking error:', err);
      toast.error(err instanceof Error ? err.message : 'Booking failed. Please try again.');
      setProcessing(false);
    }
  };

  const simulateEmailWorker = async (bookingId: string, email: string) => {
    (async () => {
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const maxAttempts = 3;
      let attempt = 0;
      let success = false;
      let lastError = '';

      while (attempt < maxAttempts && !success) {
        attempt++;
        try {
          if (attempt > 1) {
            await new Promise((resolve) => setTimeout(resolve, Math.pow(2, attempt - 1) * 1000));
          }
          const sendResult = Math.random() > 0.1;
          if (!sendResult) throw new Error('SMTP connection timeout');

          await supabase
            .from('email_logs')
            .update({
              status: 'sent',
              attempts: attempt,
              last_attempt_at: new Date().toISOString(),
              error_message: null,
            })
            .eq('booking_id', bookingId);
          success = true;
        } catch (err) {
          lastError = err instanceof Error ? err.message : 'Unknown error';
          if (attempt < maxAttempts) {
            await supabase
              .from('email_logs')
              .update({
                status: 'retrying',
                attempts: attempt,
                error_message: lastError,
                last_attempt_at: new Date().toISOString(),
              })
              .eq('booking_id', bookingId);
          }
        }
      }

      if (!success) {
        await supabase
          .from('email_logs')
          .update({
            status: 'failed',
            attempts: attempt,
            error_message: lastError,
            last_attempt_at: new Date().toISOString(),
          })
          .eq('booking_id', bookingId);
      }
    })();
  };

  if (!bookingState) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link href={`/seats/${bookingState.tmdbMovieId}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary mb-4 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Seat Selection
      </Link>

      <h1 className="text-3xl font-bold mb-8">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left: Forms */}
        <div className="lg:col-span-3 space-y-6">
          {!user && (
            <div className="bg-primary/10 border border-primary/30 rounded-xl p-4 text-sm">
              <p className="text-primary font-medium">Please <Link href="/login" className="underline">sign in</Link> or <Link href="/register" className="underline">register</Link> to complete your booking.</p>
            </div>
          )}

          {/* Customer Details */}
          <div className="bg-card rounded-xl border border-border p-6">
            <h2 className="font-semibold mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-primary text-white text-xs flex items-center justify-center font-bold">1</span>
              Customer Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Full Name</Label>
                <Input id="name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="John Doe" required />
              </div>
              <div>
                <Label htmlFor="email">Email Address</Label>
                <Input id="email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} placeholder="john@example.com" required />
              </div>
              <div>
                <Label htmlFor="phone">Phone Number</Label>
                <Input id="phone" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} placeholder="+91 98765 43210" required />
              </div>
            </div>
          </div>

          {/* Payment Details */}
          <div className="bg-card rounded-xl border border-border p-6">
            <h2 className="font-semibold mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-primary text-white text-xs flex items-center justify-center font-bold">2</span>
              Payment Details
              <Badge variant="outline" className="ml-auto text-xs">Dummy Payment</Badge>
            </h2>
            <div className="space-y-4">
              <div>
                <Label htmlFor="cardNumber">Card Number</Label>
                <div className="relative">
                  <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input id="cardNumber" value={formData.cardNumber} onChange={(e) => setFormData({ ...formData, cardNumber: e.target.value })} className="pl-9" placeholder="4242 4242 4242 4242" />
                </div>
              </div>
              <div>
                <Label htmlFor="cardName">Name on Card</Label>
                <Input id="cardName" value={formData.cardName} onChange={(e) => setFormData({ ...formData, cardName: e.target.value })} placeholder="John Doe" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="expiry">Expiry Date</Label>
                  <Input id="expiry" value={formData.expiry} onChange={(e) => setFormData({ ...formData, expiry: e.target.value })} placeholder="MM/YY" />
                </div>
                <div>
                  <Label htmlFor="cvv">CVV</Label>
                  <Input id="cvv" type="password" value={formData.cvv} onChange={(e) => setFormData({ ...formData, cvv: e.target.value })} placeholder="123" />
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Lock className="w-3 h-3" /> Your payment information is secure and encrypted
              </div>
            </div>
          </div>
        </div>

        {/* Right: Summary */}
        <div className="lg:col-span-2">
          <div className="bg-card rounded-xl border border-border p-6 sticky top-20">
            <h2 className="font-semibold mb-4">Booking Summary</h2>

            <div className="space-y-3 mb-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Movie</span>
                <span className="font-medium text-right">{bookingState.movieTitle}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Theatre</span>
                <span className="font-medium text-right">{bookingState.theatreName}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Screen</span>
                <span className="font-medium">Screen {bookingState.screenNumber}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Date</span>
                <span className="font-medium">{formatDate(bookingState.showDate)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Time</span>
                <span className="font-medium text-primary">{bookingState.showTime}</span>
              </div>
            </div>

            <div className="border-t border-border pt-4 mb-4">
              <div className="text-sm text-muted-foreground mb-2">Selected Seats</div>
              <div className="flex flex-wrap gap-1.5">
                {bookingState.selectedSeats.map((seat) => (
                  <Badge key={seat} className="bg-primary/20 text-primary">{seat}</Badge>
                ))}
              </div>
            </div>

            <div className="border-t border-border pt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {bookingState.selectedSeats.length} × {formatCurrency(bookingState.pricePerSeat)}
                </span>
                <span>{formatCurrency(bookingState.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Convenience Fee</span>
                <span className="text-green-500">FREE</span>
              </div>
              <div className="flex justify-between text-lg font-bold pt-2 border-t border-border">
                <span>Total</span>
                <span className="text-primary">{formatCurrency(bookingState.totalAmount)}</span>
              </div>
            </div>

            <Button className="w-full mt-6" size="lg" onClick={handleSubmit} disabled={processing || !user}>
              {processing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" /> Processing...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 mr-2" /> Pay & Confirm Booking
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center"><div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>}>
      <CheckoutContent />
    </Suspense>
  );
}
