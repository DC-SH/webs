import { useState } from 'react';
import { HelpCircle, ChevronDown, ChevronUp, BookOpen, Brain, Users, Shield, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface FAQItem { q: string; a: string; }

const faqByRole = {
  admin: [
    { q: 'How do I approve a new user registration?', a: 'Navigate to User Management, find the user with "Pending" status, and click the "Approve" button to grant them access.' },
    { q: 'How do I enable/disable OTP for all users?', a: 'Go to System Settings and toggle the "Require OTP / MFA" switch. This applies the change globally to all users.' },
    { q: 'How do I assign a teacher to a subject?', a: 'Go to Subjects, click Edit on the subject, and select the teacher from the "Assign Teacher" dropdown.' },
    { q: 'Can I deactivate a subject without deleting it?', a: 'Yes. Click the "Deactivate" button on any subject card. It will be hidden from teachers and students but all data is preserved.' },
  ],
  teacher: [
    { q: 'How does the AI quiz generator work?', a: 'Click "AI Generate" in the Quiz Builder. Describe your topic, difficulty, and desired question count in the chat. The AI will create a full quiz with MathTeX support.' },
    { q: 'How do I publish a quiz for students?', a: 'In the Quiz Builder, click the eye icon on any quiz to toggle between Draft and Published. Students can only see published quizzes.' },
    { q: 'How do I grade student assignment submissions?', a: 'Go to Assignments, click the eye icon to view submissions, then click "Grade" on any submission to add a score and feedback.' },
    { q: 'Can students retake quizzes?', a: 'Yes, you can set the "Max Attempts" when creating a quiz. Set it to more than 1 to allow retakes.' },
  ],
  student: [
    { q: 'How is my GPA calculated?', a: 'Your GPA is calculated from your quiz and assignment scores, weighted equally (50/50). Subject GPAs are then averaged for your cumulative GPA on a 4.0 scale.' },
    { q: 'What happens if I run out of time on a quiz?', a: 'The quiz is automatically submitted with your current answers when the timer reaches zero.' },
    { q: 'Can I edit a submitted assignment?', a: 'No, once submitted, assignments cannot be edited unless your teacher enables resubmission.' },
    { q: 'Why can\'t I see any subjects or quizzes?', a: 'You need to be enrolled in subjects by an administrator. Contact your admin if you haven\'t been enrolled yet.' },
  ],
};

export function Help() {
  const { profile } = useAuth();
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const faqs: FAQItem[] = faqByRole[profile?.role || 'student'] || [];

  const resources = [
    { icon: <BookOpen size={20} />, title: 'Getting Started Guide', desc: 'Learn the basics of navigating A-LMS', color: 'text-blue-600 bg-blue-50' },
    { icon: <Brain size={20} />, title: 'AI Quiz Generation Tutorial', desc: 'Master the AI-powered quiz builder', color: 'text-teal-600 bg-teal-50' },
    { icon: <Users size={20} />, title: 'User Management Manual', desc: 'Admin guide for managing accounts', color: 'text-amber-600 bg-amber-50' },
    { icon: <Shield size={20} />, title: 'Security & Privacy Policy', desc: 'How we keep your data safe', color: 'text-slate-600 bg-slate-50' },
  ];

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Help Center</h1>
        <p className="text-gray-500 text-sm mt-1">Find answers and learn how to use A-LMS</p>
      </div>

      <div className="bg-gradient-to-r from-blue-600 to-teal-600 rounded-xl p-6 text-white">
        <div className="flex items-center gap-3 mb-2">
          <Sparkles size={20} />
          <h2 className="font-semibold text-lg">Need personalized help?</h2>
        </div>
        <p className="text-blue-100 text-sm">Contact your system administrator or teacher for account-specific issues.</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
          <HelpCircle size={16} className="text-gray-400" />
          <h2 className="font-semibold text-gray-900">Frequently Asked Questions</h2>
          <span className="text-xs text-gray-400">— {profile?.role} guide</span>
        </div>
        <div className="divide-y divide-gray-50">
          {faqs.map((faq, i) => (
            <div key={i} className="px-6">
              <button
                onClick={() => setOpenIndex(openIndex === i ? null : i)}
                className="w-full flex items-center justify-between py-4 text-left"
              >
                <span className="font-medium text-gray-900 text-sm pr-4">{faq.q}</span>
                {openIndex === i ? <ChevronUp size={16} className="text-gray-400 flex-shrink-0" /> : <ChevronDown size={16} className="text-gray-400 flex-shrink-0" />}
              </button>
              {openIndex === i && (
                <div className="pb-4">
                  <p className="text-sm text-gray-600 bg-gray-50 rounded-lg px-4 py-3 leading-relaxed">{faq.a}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <h2 className="font-semibold text-gray-900 mb-4">Documentation Resources</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {resources.map((r, i) => (
            <div key={i} className="flex items-center gap-3 p-3 rounded-lg border border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors">
              <div className={`p-2 rounded-lg ${r.color}`}>{r.icon}</div>
              <div>
                <p className="text-sm font-medium text-gray-900">{r.title}</p>
                <p className="text-xs text-gray-400">{r.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
