import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Navbar from './components/Navbar';
import StoresPage from './pages/StoresPage';
import StorePage from './pages/StorePage';

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/" element={<StoresPage />} />
          <Route path="/store/:id" element={<StorePage />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
