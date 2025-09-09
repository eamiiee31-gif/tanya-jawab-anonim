import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Skeleton } from "@/components/ui/skeleton";

interface Answer {
  answer_text: string;
}

interface Question {
  id: string;
  question_text: string;
  image_url?: string | null;
  answers: Answer[];
}

export const AnsweredQuestionsList = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAnsweredQuestions = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setIsLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('questions')
        .select(`
          id,
          question_text,
          image_url,
          answers ( answer_text )
        `)
        .eq('student_id', user.id)
        .eq('status', 'answered');

      if (error) {
        console.error("Error fetching answered questions:", error);
      } else {
        setQuestions(data || []);
      }
      setIsLoading(false);
    };

    fetchAnsweredQuestions();
  }, []);

  return (
    <Card className="w-full mt-8">
      <CardHeader>
        <CardTitle>Pertanyaan Terjawab</CardTitle>
        <CardDescription>Berikut adalah daftar pertanyaan Anda yang telah dijawab oleh guru.</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : questions.length > 0 ? (
          <Accordion type="single" collapsible className="w-full">
            {questions.map((q) => (
              <AccordionItem value={q.id} key={q.id}>
                <AccordionTrigger>{q.question_text}</AccordionTrigger>
                <AccordionContent>
                  {q.image_url && (
                    <div className="mb-4">
                      <img src={q.image_url} alt="Gambar pertanyaan" className="rounded-md max-w-sm" />
                    </div>
                  )}
                  <p className="font-semibold mb-2">Jawaban:</p>
                  {q.answers.length > 0 ? q.answers[0].answer_text : "Jawaban belum tersedia."}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        ) : (
          <p className="text-sm text-muted-foreground text-center">Belum ada pertanyaan yang dijawab.</p>
        )}
      </CardContent>
    </Card>
  );
};