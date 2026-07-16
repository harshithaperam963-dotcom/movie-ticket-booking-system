'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-context';
import type { Booking, EmailLog } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Ticket, Mail, Clock, AlertCircle, RotateCw, Loader2, ShieldCheck, Film } from 'lucide-react';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/helpers';
import { toast } from 'sonner';

export default function AdminPage() {
  const router = useRouter();
  const { user, profile, loading: authLoading } = useAuth();

  const [stats, setStats] = useState({ totalBookings: 0, emailsSent: 0, emailsPending: 0, emailsFailed: 0, totalRevenue: 0 });
  const [failedEmails, setFailedEmails] = useState<EmailLog[]>([]);
  const [recentBookings, setRecentBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    // Total bookings + revenue
    const { data: bookingsData } = await supabase
      .from('bookings')
      .select('total_amount');

    // Email stats
    const { data: emailData } = await supabase
      .from('email_logs')
      .select('status');

    // Failed emails with booking details
    const { data: failedData } = await supabase
      .from('email_logs')
      .select(`
        *,
        booking:bookings(*)
      `)
      .eq('status', 'failed')
      .order('created_at', { ascending: false });

    // Recent bookings
    const { data: recentData } = await supabase
      .from('bookings')
      .select(`
        *,
        payment:payments(*),
        email_logs:email_logs(*)
      `)
      .order('created_at', { ascending: false })
      .limit(5);

    const allBookings = (bookingsData as { total_amount: number }[]) || [];
    const allEmails = (emailData as { status: string }[]) || [];

    setStats({
      totalBookings: allBookings.length,
      emailsSent: allEmails.filter((e) => e.status === 'sent').length,
      emailsPending: allEmails.filter((e) => e.status === 'queued' || e.status === 'retrying').length,
      emailsFailed: allEmails.filter((e) => e.status === 'failed').length,
      totalRevenue: allBookings.reduce((sum, b) => sum + Number(b.total_amount), 0),
    });

    setFailedEmails((failedData as EmailLog[]) || []);
    setRecentBookings((recentData as Booking[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }
    if (!authLoading && profile && !profile.is_admin) {
      toast.error('Access denied. Admin privileges required.');
      router.push('/dashboard');
      return;
    }
    if (user && profile?.is_admin) {
      fetchData();
    }
  }, [user, profile, authLoading, router, fetchData]);

  // Auto-refresh every 5 seconds to show email worker progress
  useEffect(() => {
    if (!user || !profile?.is_admin) return;
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [user, profile, fetchData]);

  const handleRetryEmail = async (emailLogId: string) => {
    setRetrying(emailLogId);
    try {
      // Reset to queued so the worker picks it up again
      const { error } = await supabase
        .from('email_logs')
        .update({
          status: 'queued',
          attempts: 0,
          error_message: null,
        })
        .eq('id', emailLogId);

      if (error) throw error;

      // Simulate the worker retrying
      simulateRetry(emailLogId);

      toast.success('Email retry initiated');
      fetchData();
    } catch (err) {
      toast.error('Failed to retry email');
      console.error(err);
    }
    setRetrying(null);
  };

  const simulateRetry = async (emailLogId: string) => {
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
          const sendResult = Math.random() > 0.3; // higher success on admin retry
          if (!sendResult) throw new Error('SMTP connection timeout');

          await supabase
            .from('email_logs')
            .update({
              status: 'sent',
              attempts: attempt,
              last_attempt_at: new Date().toISOString(),
              error_message: null,
            })
            .eq('id', emailLogId);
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
              .eq('id', emailLogId);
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
          .eq('id', emailLogId);
      }
      fetchData();
    })();
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const statCards = [
    { label: 'Total Bookings', value: stats.totalBookings, icon: Ticket, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Emails Sent', value: stats.emailsSent, icon: Mail, color: 'text-green-500', bg: 'bg-green-500/10' },
    { label: 'Pending Emails', value: stats.emailsPending, icon: Clock, color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
    { label: 'Failed Emails', value: stats.emailsFailed, icon: AlertCircle, color: 'text-destructive', bg: 'bg-destructive/10' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
          <ShieldCheck className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground text-sm">Monitor bookings and email delivery</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map((stat) => (
          <Card key={stat.label} className="hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{stat.label}</CardTitle>
              <div className={`w-8 h-8 rounded-lg ${stat.bg} flex items-center justify-center`}>
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Revenue Card */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="text-lg">Total Revenue</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-4xl font-bold text-primary">{formatCurrency(stats.totalRevenue)}</div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Failed Emails */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-destructive" /> Failed Emails
            </h2>
            {failedEmails.length > 0 && (
              <Badge variant="outline" className="text-destructive border-destructive/30">
                {failedEmails.length} pending retry
              </Badge>
            )}
          </div>

          {failedEmails.length === 0 ? (
            <div className="bg-card rounded-xl border border-border p-8 text-center">
              <Mail className="w-10 h-10 text-green-500 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No failed emails. All emails delivered successfully.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {failedEmails.map((log) => (
                <div key={log.id} className="bg-card rounded-xl border border-destructive/30 p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <div className="font-medium text-sm">{log.recipient_email}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {log.booking?.movie_title} · {formatDate(log.booking?.show_date || '')}
                      </div>
                    </div>
                    <Badge variant="outline" className="text-destructive border-destructive/30">
                      {log.attempts}/3 attempts
                    </Badge>
                  </div>
                  {log.error_message && (
                    <div className="text-xs text-destructive bg-destructive/10 rounded px-2 py-1 mb-3">
                      Error: {log.error_message}
                    </div>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleRetryEmail(log.id)}
                    disabled={retrying === log.id}
                    className="w-full"
                  >
                    {retrying === log.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />
                    ) : (
                      <RotateCw className="w-3.5 h-3.5 mr-1" />
                    )}
                    Retry Email
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Bookings */}
        <div>
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Ticket className="w-5 h-5 text-primary" /> Recent Bookings
          </h2>
          <div className="space-y-3">
            {recentBookings.length === 0 ? (
              <div className="bg-card rounded-xl border border-border p-8 text-center">
                <Film className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No bookings yet.</p>
              </div>
            ) : (
              recentBookings.map((booking) => {
                const emailLog = booking.email_logs?.[0];
                return (
                  <div key={booking.id} className="bg-card rounded-xl border border-border p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="font-medium text-sm">{booking.customer_name}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {booking.movie_title} · {booking.theatre_name}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-sm text-primary">{formatCurrency(booking.total_amount)}</div>
                        <div className="text-xs text-muted-foreground">{formatDateTime(booking.created_at)}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-muted-foreground">Seats:</span>
                      <span className="font-medium">{booking.seat_numbers.join(', ')}</span>
                      {emailLog && (
                        <Badge
                          variant="outline"
                          className={
                            emailLog.status === 'sent' ? 'text-green-500 border-green-500/30 ml-auto' :
                            emailLog.status === 'failed' ? 'text-destructive border-destructive/30 ml-auto' :
                            'text-yellow-500 border-yellow-500/30 ml-auto'
                          }
                        >
                          {emailLog.status}
                        </Badge>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
