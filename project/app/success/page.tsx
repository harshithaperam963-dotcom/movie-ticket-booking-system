'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { supabase } from '@/lib/supabase';
import type { Booking } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Mail, Calendar, Clock, MapPin, Film, Ticket, CreditCard, User, ArrowRight } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/helpers';

function SuccessContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const bookingId = searchParams.get('id');

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!bookingId) {
      router.push('/movies');
      return;
    }

    (async () => {
      const { data } = await supabase
        .from('bookings')
        .select(`
          *,
          payment:payments(*),
          email_logs:email_logs(*)
        `)
        .eq('id', bookingId)
        .maybeSingle();

      if (data) setBooking(data as Booking);
      setLoading(false);
    })();
  }, [bookingId, router]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <p className="text-muted-foreground mb-4">Booking not found.</p>
        <Button asChild><Link href="/movies">Back to Movies</Link></Button>
      </div>
    );
  }

  const payment = booking.payment;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Success Header */}
      <div className="text-center mb-8 animate-scale-in">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-500/20 mb-4">
          <CheckCircle2 className="w-12 h-12 text-green-500" />
        </div>
        <h1 className="text-3xl font-bold mb-2">Booking Confirmed!</h1>
        <p className="text-muted-foreground">
          Your booking is confirmed. A confirmation email has been sent.
        </p>
      </div>

      {/* Booking Ticket Card */}
      <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-xl">
        {/* Top section with movie info */}
        <div className="bg-gradient-to-r from-primary/20 to-primary/5 p-6 border-b border-border">
          <div className="flex items-start gap-4">
            <div className="relative w-16 h-24 rounded-lg overflow-hidden flex-shrink-0">
              {booking.movie_poster_url && (
                <Image src={booking.movie_poster_url} alt={booking.movie_title} fill sizes="64px" className="object-cover" />
              )}
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-bold">{booking.movie_title}</h2>
              <p className="text-sm text-muted-foreground">{booking.movie_genre}</p>
            </div>
            <Badge className="bg-green-500/20 text-green-500 hover:bg-green-500/30">
              Confirmed
            </Badge>
          </div>
        </div>

        {/* Booking details */}
        <div className="p-6 space-y-4">
          {/* Booking ID */}
          <div className="flex items-center justify-between pb-4 border-b border-dashed border-border">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Ticket className="w-4 h-4" />
              Booking ID
            </div>
            <span className="font-mono font-semibold text-primary">{booking.id.slice(0, 18).toUpperCase()}</span>
          </div>

          {/* Grid of details */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <User className="w-3.5 h-3.5" /> Customer Name
              </div>
              <span className="font-medium text-sm">{booking.customer_name}</span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <MapPin className="w-3.5 h-3.5" /> Theatre
              </div>
              <span className="font-medium text-sm">{booking.theatre_name}</span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Film className="w-3.5 h-3.5" /> Screen Number
              </div>
              <span className="font-medium text-sm">Screen {booking.screen_number}</span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Calendar className="w-3.5 h-3.5" /> Show Date
              </div>
              <span className="font-medium text-sm">{formatDate(booking.show_date || '')}</span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Clock className="w-3.5 h-3.5" /> Show Time
              </div>
              <span className="font-medium text-sm text-primary">{booking.show_time}</span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <CreditCard className="w-3.5 h-3.5" /> Payment ID
              </div>
              <span className="font-mono font-semibold text-sm">{payment?.payment_id}</span>
            </div>
          </div>

          {/* Seats */}
          <div className="pt-4 border-t border-dashed border-border">
            <div className="text-xs text-muted-foreground mb-2">Seat Numbers</div>
            <div className="flex flex-wrap gap-2">
              {booking.seat_numbers.map((seat) => (
                <Badge key={seat} className="bg-primary text-white">{seat}</Badge>
              ))}
            </div>
          </div>

          {/* Total Amount */}
          <div className="flex items-center justify-between pt-4 border-t border-border">
            <span className="font-semibold">Total Amount</span>
            <span className="text-2xl font-bold text-primary">{formatCurrency(booking.total_amount)}</span>
          </div>
        </div>

        {/* Email status */}
        <div className="bg-muted/50 px-6 py-4 border-t border-border">
          <div className="flex items-center gap-2 text-sm">
            <Mail className="w-4 h-4 text-primary" />
            <span className="text-muted-foreground">Confirmation email sent to</span>
            <span className="font-medium">{booking.customer_email}</span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3 mt-6 justify-center">
        <Button asChild variant="outline">
          <Link href="/dashboard">View My Bookings</Link>
        </Button>
        <Button asChild>
          <Link href="/movies">Book More Movies <ArrowRight className="w-4 h-4 ml-1" /></Link>
        </Button>
      </div>
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center"><div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>}>
      <SuccessContent />
    </Suspense>
  );
}
