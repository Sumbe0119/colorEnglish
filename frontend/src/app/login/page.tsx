import { AuthLayout } from '@/components/auth/auth-layout';
import { RedirectIfSignedIn } from '@/components/auth/redirect-if-signed-in';
import { LoginForm } from '@/components/auth/login-form';

export default function LoginPage() {
  return (
    <AuthLayout footerText="Бүртгэл байхгүй юу?" footerLinkText="Бүртгүүлэх" footerLinkHref="/register">
      <RedirectIfSignedIn />
      <LoginForm />
    </AuthLayout>
  );
}
