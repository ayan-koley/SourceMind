import { Outlet, useNavigate } from 'react-router';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '@/context/AuthContext';
import { NotebookProvider } from '@/context/NotebookContext';
import { useEffect } from 'react';
import { authClient } from './lib/auth-client';

export default function App() {

  const {data: session } = authClient.useSession();
  const navigate = useNavigate();
  
  useEffect(() => {
    if (session) {
      navigate('/notebooks');
    }
  }, [session]);

  return (
    <AuthProvider>
      <NotebookProvider>
        <Outlet />
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: '#18181b',
              color: '#f4f4f5',
              border: '1px solid #27272a',
              fontSize: '12px',
            },
          }}
        />
      </NotebookProvider>
    </AuthProvider>
  );
}
