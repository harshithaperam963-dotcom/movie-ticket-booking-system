'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-context';
import type { Booking } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Ticket, Calendar, Clock, MapPin, Film, CreditCard, Mail, FilmIcon } from 'lucide-react';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/helpers';

export default function DashboardPage() {
  const router = useRouter();
  const { user, profile, loading: authLoading } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }

    if (user) {
      (async () => {
        const { data } = await supabase
          .from('bookings')
          .select(`
            *,
            payment:payments(*),
            email_logs:email_logs(*)
          `)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        setBookings((data as Booking[]) || []);
        setLoading(false);
      })();
    }
  }, [user, authLoading, router]);

  if (authLoading || loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">My Bookings</h1>
        <p className="text-muted-foreground">Welcome back, {profile?.full_name || 'User'}! Here are your booking records.</p>
      </div>

      {bookings.length === 0 ? (
        <div className="text-center py-20 bg-card rounded-xl border border-border">
          <FilmIcon className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground mb-4">You haven&apos;t booked any tickets yet.</p>
          <Button asChild>
            <Link href="/movies">Browse Movies</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const payment = booking.payment;
            const emailLog = booking.email_logs?.[0];

            return (
              <div key={booking.id} className="bg-card rounded-xl border border-border overflow-hidden hover:shadow-lg transition-shadow">
                <div className="flex flex-col sm:flex-row">
                  {/* Left: Movie poster + info */}
                  <div className="sm:w-48 bg-gradient-to-br from-primary/20 to-primary/5 p-5 flex sm:flex-col items-center gap-3 sm:gap-2">
                    <div className="relative w-12 h-18 rounded-lg overflow-hidden flex-shrink-0">
                      {booking.movie_poster_url && (
                        <Image src={booking.movie_poster_url} alt={booking.movie_title} fill sizes="48px" className="object-cover" />
                      )}
                    </div>
                    <div className="text-center sm:text-left">
                      <h3 className="font-bold text-sm">{booking.movie_title}</h3>
                      <p className="text-xs text-muted-foreground">{booking.movie_genre}</p>
                    </div>
                  </div>

                  {/* Right: Details */}
                  <div className="flex-1 p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-xs text-muted-foreground">Booking ID:</span>
                          <span className="font-mono text-xs font-semibold text-primary">{booking.id.slice(0, 18).toUpperCase()}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Booked on {formatDateTime(booking.created_at)}
                        </div>
                      </div>
                      <Badge className="bg-green-500/20 text-green-500 hover:bg-green-500/30">
                        {booking.status}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                        <span>{booking.theatre_name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Film className="w-3.5 h-3.5 text-muted-foreground" />
                        <span>Screen {booking.screen_number}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                        <span>{formatDate(booking.show_date || '')}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                        <span className="text-primary font-medium">{booking.show_time}</span>
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-border flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">Seats:</span>
                        <div className="flex flex-wrap gap-1">
                          {booking.seat_numbers.map((seat) => (
                            <Badge key={seat} variant="outline" className="text-xs">{seat}</Badge>
                          ))}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-muted-foreground">Total</div>
                        <div className="font-bold text-primary">{formatCurrency(booking.total_amount)}</div>
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-border flex items-center justify-between flex-wrap gap-2 text-xs">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <CreditCard className="w-3.5 h-3.5" />
                        <span className="font-mono">{payment?.payment_id}</span>
                      </div>
                      {emailLog && (
                        <div className="flex items-center gap-2">
                          <Mail className="w-3.5 h-3.5" />
                          <Badge
                            variant="outline"
                            className={
                              emailLog.status === 'sent' ? 'text-green-500 border-green-500/30' :
                              emailLog.status === 'failed' ? 'text-destructive border-destructive/30' :
                              'text-yellow-500 border-yellow-500/30'
                            }
                          >
                            Email: {emailLog.status}
                          </Badge>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
