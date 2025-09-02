import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { FaGoogle, FaFacebook } from "react-icons/fa";
import { MadeWithDyad } from "@/components/made-with-dyad";

const Index = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const checkUserRoleAndRedirect = async (session: any) => {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single();

      if (error) {
        console.error("Error fetching profile:", error.message);
        return;
      }

      if (profile) {
        if (profile.role === 'guru') {
          navigate('/guru/dashboard');
        } else if (profile.role === 'murid') {
          navigate('/murid/tanya-jawab');
        }
      }
    };

    const handleSession = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
            await checkUserRoleAndRedirect(session);
        }
    };

    handleSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        checkUserRoleAndRedirect(session);
      }
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, [navigate]);

  const handleOAuthLogin = async (provider: 'google' | 'facebook') => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: window.location.origin,
      },
    });
    if (error) {
      console.error(`${provider} login error:`, error.message);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
      <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-lg shadow-md">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900">Selamat Datang</h1>
          <p className="mt-2 text-sm text-gray-600">Silakan login untuk melanjutkan</p>
        </div>
        <div className="space-y-4">
          <Button onClick={() => handleOAuthLogin('google')} className="w-full flex items-center justify-center gap-3">
            <FaGoogle className="w-5 h-5" />
            <span>Login dengan Google</span>
          </Button>
          <Button onClick={() => handleOAuthLogin('facebook')} className="w-full flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-700 text-white">
            <FaFacebook className="w-5 h-5" />
            <span>Login dengan Facebook</span>
          </Button>
        </div>
      </div>
      <div className="absolute bottom-0 w-full">
        <MadeWithDyad />
      </div>
    </div>
  );
};

export default Index;