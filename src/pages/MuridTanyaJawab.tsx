import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { QuestionForm } from "@/components/QuestionForm";
import { AnsweredQuestionsList } from "@/components/AnsweredQuestionsList";
import { MadeWithDyad } from "@/components/made-with-dyad";

const MuridTanyaJawab = () => {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center p-4 md:p-8">
      <div className="w-full max-w-4xl">
        <header className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Tanya Jawab Murid</h1>
          <Button variant="outline" onClick={handleLogout}>Logout</Button>
        </header>
        
        <main className="space-y-8">
          <QuestionForm />
          <AnsweredQuestionsList />
        </main>
      </div>
      <div className="absolute bottom-0 w-full">
        <MadeWithDyad />
      </div>
    </div>
  );
};

export default MuridTanyaJawab;