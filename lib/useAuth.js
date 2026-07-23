import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from './supabaseClient';

export function useRequireRole(requiredRole) {
  const [staffUser, setStaffUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    let mounted = true;

    async function check() {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        router.replace('/login');
        return;
      }

      const { data: staffRow, error } = await supabase
        .from('staff')
        .select('name, role')
        .eq('id', session.user.id)
        .single();

      if (error || !staffRow || staffRow.role !== requiredRole) {
        await supabase.auth.signOut();
        router.replace('/login');
        return;
      }

      if (mounted) {
        setStaffUser({ email: session.user.email, ...staffRow });
        setLoading(false);
      }
    }

    check();
    return () => { mounted = false; };
  }, [requiredRole, router]);

  return { staffUser, loading };
}