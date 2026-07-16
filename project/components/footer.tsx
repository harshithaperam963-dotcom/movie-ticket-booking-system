import Link from 'next/link';
import { Ticket, Mail, Phone, MapPin, Facebook, Twitter, Instagram, Youtube } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-card border-t border-border mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2">
              <div className="bg-primary p-1.5 rounded-lg">
                <Ticket className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold">
                Book<span className="text-primary">My</span>Show
              </span>
            </Link>
            <p className="text-sm text-muted-foreground">
              Your one-stop destination for booking movie tickets online. Watch the latest movies in the best theatres.
            </p>
            <div className="flex gap-3">
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors" aria-label="Facebook">
                <Facebook className="w-5 h-5" />
              </a>
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors" aria-label="Twitter">
                <Twitter className="w-5 h-5" />
              </a>
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors" aria-label="Instagram">
                <Instagram className="w-5 h-5" />
              </a>
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors" aria-label="Youtube">
                <Youtube className="w-5 h-5" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/movies" className="hover:text-primary transition-colors">All Movies</Link></li>
              <li><Link href="/dashboard" className="hover:text-primary transition-colors">My Bookings</Link></li>
              <li><Link href="/admin" className="hover:text-primary transition-colors">Admin Dashboard</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4">Categories</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/movies?genre=Action" className="hover:text-primary transition-colors">Action</Link></li>
              <li><Link href="/movies?genre=Drama" className="hover:text-primary transition-colors">Drama</Link></li>
              <li><Link href="/movies?genre=Sci-Fi" className="hover:text-primary transition-colors">Sci-Fi</Link></li>
              <li><Link href="/movies?genre=Romance" className="hover:text-primary transition-colors">Romance</Link></li>
              <li><Link href="/movies?genre=Thriller" className="hover:text-primary transition-colors">Thriller</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4">Contact Us</h3>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-primary" /> support@bookmyshow.com
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-primary" /> +91 98765 43210
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary" /> Bangalore, India
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border mt-8 pt-8 text-center text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} BookMyShow Clone. Built as an internship project. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
