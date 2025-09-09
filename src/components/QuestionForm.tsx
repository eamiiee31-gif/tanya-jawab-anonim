import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { showError, showSuccess } from "@/utils/toast";

interface Teacher {
  id: string;
  full_name: string;
}

interface Subject {
  id: string;
  name: string;
}

export const QuestionForm = () => {
  const [questionText, setQuestionText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<string | undefined>();
  const [selectedSubject, setSelectedSubject] = useState<string | undefined>();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      const { data: teachersData, error: teachersError } = await supabase.from('teachers').select('*');
      if (teachersError) console.error("Error fetching teachers:", teachersError);
      else setTeachers(teachersData || []);

      const { data: subjectsData, error: subjectsError } = await supabase.from('subjects').select('*');
      if (subjectsError) console.error("Error fetching subjects:", subjectsError);
      else setSubjects(subjectsData || []);
    };
    fetchData();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) {
      showError("Pertanyaan tidak boleh kosong.");
      return;
    }
    if (!selectedTeacher && !selectedSubject) {
      showError("Silakan pilih guru atau mata pelajaran.");
      return;
    }

    setIsLoading(true);
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      showError("Anda harus login untuk bertanya.");
      setIsLoading(false);
      return;
    }

    let imageUrl: string | null = null;
    if (selectedFile) {
      const filePath = `${user.id}/${Date.now()}_${selectedFile.name}`;
      const { error: uploadError } = await supabase.storage
        .from('question_images')
        .upload(filePath, selectedFile);

      if (uploadError) {
        showError("Gagal mengunggah gambar: " + uploadError.message);
        setIsLoading(false);
        return;
      }

      const { data: urlData } = supabase.storage
        .from('question_images')
        .getPublicUrl(filePath);
      
      imageUrl = urlData.publicUrl;
    }

    const { error } = await supabase.from('questions').insert({
      question_text: questionText,
      student_id: user.id,
      teacher_id: selectedTeacher,
      subject_id: selectedSubject,
      is_anonymous: true,
      status: 'unanswered',
      image_url: imageUrl,
    });

    setIsLoading(false);

    if (error) {
      showError("Gagal mengirim pertanyaan: " + error.message);
    } else {
      showSuccess("Pertanyaan berhasil dikirim!");
      setQuestionText("");
      setSelectedFile(null);
      setSelectedTeacher(undefined);
      setSelectedSubject(undefined);
      // Reset file input
      const fileInput = document.getElementById('picture') as HTMLInputElement;
      if (fileInput) fileInput.value = "";
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Ajukan Pertanyaan</CardTitle>
        <CardDescription>Kirim pertanyaan Anda secara anonim, dengan atau tanpa gambar pendukung.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Textarea
            placeholder="Tulis pertanyaan Anda di sini..."
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            rows={5}
          />
          <div className="space-y-2">
            <Label htmlFor="picture">Unggah Gambar (Opsional)</Label>
            <Input id="picture" type="file" accept="image/*" onChange={handleFileChange} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select onValueChange={setSelectedTeacher} value={selectedTeacher}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih Guru (Opsional)" />
              </SelectTrigger>
              <SelectContent>
                {teachers.map((teacher) => (
                  <SelectItem key={teacher.id} value={teacher.id}>{teacher.full_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select onValueChange={setSelectedSubject} value={selectedSubject}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih Mata Pelajaran (Opsional)" />
              </SelectTrigger>
              <SelectContent>
                {subjects.map((subject) => (
                  <SelectItem key={subject.id} value={subject.id}>{subject.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" disabled={isLoading} className="w-full">
            {isLoading ? "Mengirim..." : "Kirim Pertanyaan"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};