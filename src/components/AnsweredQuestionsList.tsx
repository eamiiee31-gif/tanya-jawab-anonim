import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { showError, showSuccess } from "@/utils/toast";
import { Trash2 } from "lucide-react";

interface Answer {
  answer_text: string;
}

interface Question {
  id: string;
  question_text: string;
  answers: Answer[];
}

export const AnsweredQuestionsList = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const [questionToDelete, setQuestionToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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

  const openDeleteConfirm = (questionId: string) => {
    setQuestionToDelete(questionId);
    setIsAlertOpen(true);
  };

  const handleDeleteQuestion = async () => {
    if (!questionToDelete) return;

    setIsDeleting(true);

    // Pertama, hapus jawaban yang terkait dengan pertanyaan
    const { error: deleteAnswersError } = await supabase
      .from('answers')
      .delete()
      .eq('question_id', questionToDelete);

    if (deleteAnswersError) {
      showError("Gagal menghapus jawaban terkait: " + deleteAnswersError.message);
      setIsDeleting(false);
      setIsAlertOpen(false);
      setQuestionToDelete(null);
      return;
    }

    // Kemudian, hapus pertanyaannya
    const { error: deleteQuestionError } = await supabase
      .from('questions')
      .delete()
      .eq('id', questionToDelete);

    setIsDeleting(false);
    setIsAlertOpen(false);

    if (deleteQuestionError) {
      showError("Gagal menghapus pertanyaan: " + deleteQuestionError.message);
    } else {
      showSuccess("Pertanyaan berhasil dihapus.");
      setQuestions(prevQuestions => prevQuestions.filter(q => q.id !== questionToDelete));
    }
    setQuestionToDelete(null);
  };

  return (
    <>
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
                    <p className="font-semibold mb-2">Jawaban:</p>
                    <p className="pb-4">{q.answers.length > 0 ? q.answers[0].answer_text : "Jawaban belum tersedia."}</p>
                    <div className="flex justify-end mt-2 border-t pt-4">
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => openDeleteConfirm(q.id)}
                        disabled={isDeleting}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Hapus
                      </Button>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          ) : (
            <p className="text-sm text-muted-foreground text-center">Belum ada pertanyaan yang dijawab.</p>
          )}
        </CardContent>
      </Card>
      <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apakah Anda yakin?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini tidak dapat dibatalkan. Ini akan menghapus pertanyaan dan jawabannya secara permanen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setQuestionToDelete(null)}>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteQuestion} disabled={isDeleting} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {isDeleting ? "Menghapus..." : "Ya, Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};