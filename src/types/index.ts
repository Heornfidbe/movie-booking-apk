export interface User {
  uid: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  createdAt: string;
}

export interface Movie {
  id: string;
  title: string;
  description: string;
  duration: number;
  language: string;
  releaseDate: string;
  genre: string[];
  rating: number;
  posterUrl: string;
  bannerUrl: string;
  isNewRelease: boolean;
  createdAt: string;
}

export interface City {
  id: string;
  name: string;
  state: string;
}

export interface Theatre {
  id: string;
  name: string;
  cityId: string;
  location: string;
  screens: number;
  latitude?: number;
  longitude?: number;
}

export interface Show {
  id: string;
  movieId: string;
  theatreId: string;
  cityId: string;
  date: string;
  time: string;
  price: number;
  screenNumber: number;
  totalSeats: number;
  bookedSeats: string[];
}

export interface Booking {
  id: string;
  userId: string;
  movieId: string;
  theatreId: string;
  showId: string;
  seats: string[];
  totalAmount: number;
  bookingDate: string;
  bookingStatus: 'confirmed' | 'cancelled' | 'pending_approval';
  screenshotUrl?: string | null;
  movieTitle?: string;
  theatreName?: string;
  showTime?: string;
  showDate?: string;
  posterUrl?: string;
}

export type RootStackParamList = {
  Auth: undefined;
  UserMain: undefined;
  AdminMain: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  Home: undefined;
  MovieDetails: { movieId: string };
  TheatreSelection: { movieId: string; movieTitle: string };
  SeatSelection: { showId: string; movieId: string; theatreId: string; movieTitle: string; theatreName: string; showTime: string; showDate: string; price: number; totalSeats: number; bookedSeats: string[] };
  Payment: { showId: string; movieId: string; theatreId: string; movieTitle: string; theatreName: string; showTime: string; showDate: string; seats: string[]; totalAmount: number; posterUrl?: string };
  TicketConfirmation: { bookingId: string };
  MyBookings: undefined;
  AdminDashboard: undefined;
  ManageMovies: undefined;
  ManageTheatres: undefined;
  ManageShows: undefined;
  AdminBookings: undefined;
  AddEditMovie: { movie?: Movie };
  AddEditTheatre: { theatre?: Theatre };
  AddEditShow: { show?: Show };
};
