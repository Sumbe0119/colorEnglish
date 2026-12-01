import { AuthLayout } from '@/components/auth/auth-layout';
import { RedirectIfSignedIn } from '@/components/auth/redirect-if-signed-in';
import { RegisterForm } from '@/components/auth/register-form';

export default function RegisterPage() {
  return (
    <AuthLayout
      footerText="Бүртгэлтэй юу?"
      footerLinkText="Нэвтрэх"
      footerLinkHref="/login"
    >
      <RedirectIfSignedIn />
      <RegisterForm />
    </AuthLayout>
  );
}
