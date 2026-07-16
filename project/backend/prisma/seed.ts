/**
 * Seed script — populates the database with sample data.
 * Run: npm run prisma:seed
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // --- Users ----------------------------------------------------------------
  const adminPassword = await bcrypt.hash('admin123', 10);
  const userPassword = await bcrypt.hash('user123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@moviebooking.com' },
    update: {},
    create: {
      email: 'admin@moviebooking.com',
      password: adminPassword,
      full_name: 'Admin User',
      phone: '9999999999',
      is_admin: true,
    },
  });

  const user = await prisma.user.upsert({
    where: { email: 'user@moviebooking.com' },
    update: {},
    create: {
      email: 'user@moviebooking.com',
      password: userPassword,
      full_name: 'Test User',
      phone: '8888888888',
      is_admin: false,
    },
  });

  console.log(`  ✓ Users: admin=${admin.email}, user=${user.email}`);

  // --- Movies ---------------------------------------------------------------
  const movie1 = await prisma.movie.upsert({
    where: { title: 'Inception' },
    update: {},
    create: {
      title: 'Inception',
      description: 'A thief who steals corporate secrets through dream-sharing technology.',
      poster_url: 'https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCAYoYp0a8vgzGz.jpg',
      backdrop_url: 'https://image.tmdb.org/t/p/original/s3TBrRGB1iav7gFOCNx3H31MoES.jpg',
      genre: 'Sci-Fi, Action',
      duration_mins: 148,
      rating: 8.8,
      release_date: new Date('2010-07-16'),
      featured: true,
    },
  });

  const movie2 = await prisma.movie.upsert({
    where: { title: 'Interstellar' },
    update: {},
    create: {
      title: 'Interstellar',
      description: 'A team of explorers travel through a wormhole in space in an attempt to ensure humanity\'s survival.',
      poster_url: 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6cxlw3O3k.jpg',
      backdrop_url: 'https://image.tmdb.org/t/p/original/pbrkL804c8y4dvR3fFwsiu0mRJ5.jpg',
      genre: 'Sci-Fi, Drama',
      duration_mins: 169,
      rating: 8.6,
      release_date: new Date('2014-11-07'),
      featured: true,
    },
  });

  const movie3 = await prisma.movie.upsert({
    where: { title: 'The Dark Knight' },
    update: {},
    create: {
      title: 'The Dark Knight',
      description: 'Batman faces the Joker, a criminal mastermind who plunges Gotham into anarchy.',
      poster_url: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux9nXv5JLpmhALeD.jpg',
      backdrop_url: 'https://image.tmdb.org/t/p/original/hqkIcbrOHL86UncnHIsHVcVmzue.jpg',
      genre: 'Action, Crime, Drama',
      duration_mins: 152,
      rating: 9.0,
      release_date: new Date('2008-07-18'),
      featured: true,
    },
  });

  console.log(`  ✓ Movies: ${movie1.title}, ${movie2.title}, ${movie3.title}`);

  // --- Theatres -------------------------------------------------------------
  const theatre1 = await prisma.theatre.upsert({
    where: { name: 'PVR Cinemas - Phoenix Mall' },
    update: {},
    create: {
      name: 'PVR Cinemas - Phoenix Mall',
      address: 'Phoenix Market City, Whitefield',
      city: 'Bangalore',
    },
  });

  const theatre2 = await prisma.theatre.upsert({
    where: { name: 'INOX - Forum Mall' },
    update: {},
    create: {
      name: 'INOX - Forum Mall',
      address: 'Forum Mall, Koramangala',
      city: 'Bangalore',
    },
  });

  console.log(`  ✓ Theatres: ${theatre1.name}, ${theatre2.name}`);

  // --- Screens --------------------------------------------------------------
  const screen1 = await prisma.screen.create({
    data: { theatre_id: theatre1.id, screen_number: 1, rows_count: 10, seats_per_row: 15 },
  }).catch(() => null);

  const screen2 = await prisma.screen.create({
    data: { theatre_id: theatre1.id, screen_number: 2, rows_count: 8, seats_per_row: 12 },
  }).catch(() => null);

  const screen3 = await prisma.screen.create({
    data: { theatre_id: theatre2.id, screen_number: 1, rows_count: 12, seats_per_row: 20 },
  }).catch(() => null);

  console.log(`  ✓ Screens created`);

  // --- Shows ----------------------------------------------------------------
  if (screen1) {
    await prisma.show.create({
      data: {
        movie_id: movie1.id,
        theatre_id: theatre1.id,
        screen_id: screen1.id,
        show_date: new Date('2025-12-20'),
        show_time: '19:30',
        price_per_seat: 250,
      },
    }).catch(() => null);
  }

  if (screen2) {
    await prisma.show.create({
      data: {
        movie_id: movie2.id,
        theatre_id: theatre1.id,
        screen_id: screen2.id,
        show_date: new Date('2025-12-20'),
        show_time: '14:00',
        price_per_seat: 300,
      },
    }).catch(() => null);
  }

  if (screen3) {
    await prisma.show.create({
      data: {
        movie_id: movie3.id,
        theatre_id: theatre2.id,
        screen_id: screen3.id,
        show_date: new Date('2025-12-21'),
        show_time: '21:00',
        price_per_seat: 350,
      },
    }).catch(() => null);
  }

  console.log(`  ✓ Shows created`);
  console.log('✅ Seeding complete!');
  console.log('');
  console.log('Demo credentials:');
  console.log('  Admin: admin@moviebooking.com / admin123');
  console.log('  User:  user@moviebooking.com / user123');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
