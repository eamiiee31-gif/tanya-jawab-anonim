import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { showError, showSuccess } from "@/utils/toast";
import { MadeWithDyad } from "@/components/made-with-dyad";
import { Sparkles } from "lucide-react";

interface Question {
  id: string;
  question_text: string;
}

const GuruDashboard = () => {
  const navigate = useNavigate();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [answerTexts, setAnswerTexts] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState<string | null>(null);

  useEffect(() => {
    const fetchUnansweredQuestions = async () => {
      setIsLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setIsLoading(false);
        navigate("/");
        return;
      }

      const { data, error } = await supabase
        .from('questions')
        .select('id, question_text')
        .eq('status', 'unanswered')
        .or(`teacher_id.eq.${user.id},teacher_id.is.null`)
        .order('created_at', { ascending: true });

      if (error) {
        showError("Gagal memuat pertanyaan: " + error.message);
      } else {
        setQuestions(data || []);
      }
      setIsLoading(false);
    };

    fetchUnansweredQuestions();
  }, [navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const handleAiAssist = async (questionId: string, questionText: string) => {
    setIsAiLoading(questionId);
    // Simulasi panggilan ke API AI
    await new Promise(resolve => setTimeout(resolve, 1500));

    const aiResponse = `Tentu, saya akan bantu. Berdasarkan pertanyaan "${questionText}", berikut adalah draf jawaban yang bisa Anda gunakan atau modifikasi:\n\n[Di sini Anda bisa menulis jawaban yang terstruktur dan informatif. Jelaskan konsepnya dengan jelas, berikan contoh jika perlu, dan akhiri dengan kalimat yang mendorong murid untuk bertanya lagi jika masih ada yang kurang jelas.]\n\nSemoga ini membantu!`;
    
    setAnswerTexts(prev => ({ ...prev, [questionId]: aiResponse }));
    setIsAiLoading(null);
  };

  const handleAnswerSubmit = async (e: React.FormEvent, questionId: string) => {
    e.preventDefault();
    const answerText = answerTexts[questionId];
    if (!answerText || !answerText.trim()) {
      showError("Jawaban tidak boleh kosong.");
      return;
    }

    setIsSubmitting(questionId);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      showError("Sesi Anda telah berakhir. Silakan login kembali.");
      setIsSubmitting(null);
      return;
    }

    const { error: answerError } = await supabase.from('answers').insert({
        question_id: questionId,
        answer_text: answerText,
        teacher_id: user.id,
    });

    if (answerError) {
        showError("Gagal mengirim jawaban: " + answerError.message);
        setIsSubmitting(null);
        return;
    }

    const { error: questionUpdateError } = await supabase
        .from('questions')
        .update({ status: 'answered' })
        .eq('id', questionId);
    
    if (questionUpdateError) {
        showError("Gagal memperbarui status pertanyaan: " + questionUpdateError.message);
        setIsSubmitting(null);
        return;
    }

    showSuccess("Jawaban berhasil dikirim!");
    setQuestions(questions.filter((q) => q.id !== questionId));
    setAnswerTexts(prev => {
        const newAnswers = { ...prev };
        delete newAnswers[questionId];
        return newAnswers;
    });
    setIsSubmitting(null);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center p-4 md:p-8">
      <div className="w-full max-w-4xl">
        <header className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Dasbor Guru</h1>
          <Button variant="outline" onClick={handleLogout}>Logout</Button>
        </header>
        
        <main>
          <Card>
            <CardHeader>
              <CardTitle>Pertanyaan Untuk Anda</CardTitle>
              <CardDescription>Berikut adalah daftar pertanyaan dari murid yang menunggu jawaban Anda.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-4">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : questions.length > 0 ? (
                <Accordion type="single" collapsible className="w-full">
                  {questions.map((q) => (
                    <AccordionItem value={q.id} key={q.id}>
                      <AccordionTrigger>{q.question_text}</AccordionTrigger>
                      <AccordionContent>
                        <form onSubmit={(e) => handleAnswerSubmit(e, q.id)} className="space-y-4">
                          <Textarea
                            placeholder="Tulis jawaban Anda di sini atau gunakan bantuan AI..."
                            rows={6}
                            value={answerTexts[q.id] || ""}
                            onChange={(e) => setAnswerTexts({ ...answerTexts, [q.id]: e.target.value })}
                          />
                          <div className="flex items-center gap-2">
                            <Button type="submit" disabled={isSubmitting === q.id || isAiLoading === q.id}>
                              {isSubmitting === q.id ? "Mengirim..." : "Kirim Jawaban"}
                            </Button>
                            <Button 
                              type="button" 
                              variant="outline" 
                              onClick={() => handleAiAssist(q.id, q.question_text)}
                              disabled={isAiLoading === q.id || isSubmitting === q.id}
                            >
                              <Sparkles className="mr-2 h-4 w-4" />
                              {isAiLoading === q.id ? "AI Bekerja..." : "Bantuan AI"}
                            </Button>
                          </div>
                        </form>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">Tidak ada pertanyaan yang belum dijawab saat ini. Kerja bagus!</p>
              )}
            </CardContent>
          </Card>
        </main>
      </div>
      <div className="absolute bottom-0 w-full">
        <MadeWithDyad />
      </div>
    </div>
  );
};

export default GuruDashboard;