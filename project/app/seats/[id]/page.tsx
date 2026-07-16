'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import type { Booking } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Monitor, Loader2 } from 'lucide-react';
import { formatCurrency, formatDate, seatLabel } from '@/lib/helpers';
import { toast } from 'sonner';

interface SelectedShow {
  tmdbMovieId: number;
  movieTitle: string;
  moviePosterUrl: string;
  movieGenre: string;
  theatreName: string;
  screenNumber: number;
  showDate: string;
  showTime: string;
  pricePerSeat: number;
}

export default function SeatSelectionPage() {
  const params = useParams();
  const router = useRouter();
  const movieId = params.id as string;

  const [showInfo, setShowInfo] = useState<SelectedShow | null>(null);
  const [bookedSeats, setBookedSeats] = useState<string[]>([]);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [proceeding, setProceeding] = useState(false);

  useEffect(() => {
    const stateStr = sessionStorage.getItem('selectedShow');
    if (stateStr) {
      setShowInfo(JSON.parse(stateStr) as SelectedShow);
    } else {
      toast.error('No show selected. Please pick a movie and show time.');
      router.push(`/movies/${movieId}`);
      return;
    }
    setLoading(false);
  }, [movieId, router]);

  useEffect(() => {
    if (!showInfo) return;

    (async () => {
      // Fetch existing bookings for the same movie + show date + show time
      const { data: bookingsData } = await supabase
        .from('bookings')
        .select('seat_numbers')
        .eq('tmdb_movie_id', showInfo.tmdbMovieId)
        .eq('show_date', showInfo.showDate)
        .eq('show_time', showInfo.showTime);

      if (bookingsData) {
        const allBooked = (bookingsData as Booking[]).flatMap((b) => b.seat_numbers);
        setBookedSeats(allBooked);
      }
    })();
  }, [showInfo]);

  const toggleSeat = (seat: string) => {
    if (bookedSeats.includes(seat)) return;
    setSelectedSeats((prev) =>
      prev.includes(seat)
        ? prev.filter((s) => s !== seat)
        : [...prev, seat].sort()
    );
  };

  const handleProceed = () => {
    if (selectedSeats.length === 0) {
      toast.error('Please select at least one seat');
      return;
    }
    setProceeding(true);

    const state = {
      ...showInfo,
      selectedSeats,
      totalAmount: selectedSeats.length * (showInfo?.pricePerSeat || 0),
    };
    sessionStorage.setItem('bookingState', JSON.stringify(state));
    router.push('/checkout');
  };

  if (loading || !showInfo) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const rows = 8;
  const seatsPerRow = 10;
  const totalAmount = selectedSeats.length * showInfo.pricePerSeat;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link href={`/movies/${movieId}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary mb-4 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Movie
      </Link>

      <div className="bg-card rounded-xl border border-border p-6 mb-6">
        <h1 className="text-2xl font-bold mb-2">{showInfo.movieTitle}</h1>
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{showInfo.theatreName}</span>
          <span>·</span>
          <span>Screen {showInfo.screenNumber}</span>
          <span>·</span>
          <span>{formatDate(showInfo.showDate)}</span>
          <span>·</span>
          <span className="text-primary font-medium">{showInfo.showTime}</span>
        </div>
      </div>

      {/* Screen */}
      <div className="mb-8">
        <div className="relative mx-auto max-w-2xl">
          <div className="h-2 bg-gradient-to-r from-transparent via-primary to-transparent rounded-full mb-2" />
          <div className="text-center text-xs text-muted-foreground uppercase tracking-widest mb-8 flex items-center justify-center gap-2">
            <Monitor className="w-4 h-4" /> All Eyes This Way
          </div>
        </div>

        {/* Seat Layout */}
        <div className="overflow-x-auto pb-4">
          <div className="inline-flex flex-col items-center gap-2 min-w-full">
            {Array.from({ length: rows }).map((_, rowIdx) => (
              <div key={rowIdx} className="flex items-center gap-1.5">
                <span className="w-6 text-center text-xs text-muted-foreground font-medium">
                  {String.fromCharCode(65 + rowIdx)}
                </span>
                {Array.from({ length: seatsPerRow }).map((_, seatIdx) => {
                  const seat = seatLabel(rowIdx, seatIdx);
                  const isBooked = bookedSeats.includes(seat);
                  const isSelected = selectedSeats.includes(seat);
                  const isAisle = seatIdx === Math.floor(seatsPerRow / 2);

                  return (
                    <div key={seatIdx} className="flex items-center">
                      {isAisle && <div className="w-4" />}
                      <button
                        onClick={() => toggleSeat(seat)}
                        disabled={isBooked}
                        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-t-lg rounded-b-sm text-[10px] font-medium transition-all duration-200 ${
                          isBooked
                            ? 'bg-muted text-muted-foreground/40 cursor-not-allowed'
                            : isSelected
                            ? 'bg-primary text-white scale-110 shadow-lg shadow-primary/40'
                            : 'bg-secondary text-secondary-foreground hover:bg-primary/30 hover:scale-105 cursor-pointer'
                        }`}
                        title={seat}
                      >
                        {seatIdx + 1}
                      </button>
                    </div>
                  );
                })}
                <span className="w-6 text-center text-xs text-muted-foreground font-medium">
                  {String.fromCharCode(65 + rowIdx)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-6 mb-6">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-secondary rounded-t-lg rounded-b-sm" />
          <span className="text-sm text-muted-foreground">Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-primary rounded-t-lg rounded-b-sm" />
          <span className="text-sm text-muted-foreground">Selected</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-muted rounded-t-lg rounded-b-sm" />
          <span className="text-sm text-muted-foreground">Booked</span>
        </div>
      </div>

      {/* Summary Bar */}
      <div className="sticky bottom-0 bg-card/95 backdrop-blur-md border border-border rounded-xl p-4 shadow-2xl">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="space-y-1">
            {selectedSeats.length > 0 ? (
              <>
                <div className="text-sm text-muted-foreground">Selected Seats</div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedSeats.map((seat) => (
                    <Badge key={seat} className="bg-primary/20 text-primary">{seat}</Badge>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No seats selected yet</p>
            )}
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-sm text-muted-foreground">Total Amount</div>
              <div className="text-2xl font-bold text-primary">{formatCurrency(totalAmount)}</div>
            </div>
            <Button onClick={handleProceed} disabled={selectedSeats.length === 0 || proceeding} size="lg">
              {proceeding ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Proceed to Checkout'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
