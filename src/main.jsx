import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { StoreDataProvider } from './lib/stats';
import WelcomeModal from './components/WelcomeModal';
import StoreUpdateModal from './components/StoreUpdateModal';
import Shell from './components/Shell';
import Home, { Apps } from './pages/Home';
import AppDetails from './pages/AppDetails';
import Favorites from './pages/Favorites';
import Submit from './pages/Submit';
import Admin from './pages/Admin';
import NotFound from './pages/NotFound';
import './index.css';

const router = createBrowserRouter([
  {
    element: <Shell />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/apps', element: <Apps /> },
      { path: '/app/:slug', element: <AppDetails /> },
      { path: '/favorites', element: <Favorites /> },
      { path: '/submit', element: <Submit /> },
      { path: '/admin', element: <Admin /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

createRoot(document.getElementById('root')).render(
  <StoreDataProvider>
    <WelcomeModal />
    <StoreUpdateModal />
    <RouterProvider router={router} />
  </StoreDataProvider>,
);