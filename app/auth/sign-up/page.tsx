import { AuthShell } from '@/components/auth-shell'
import { SignUpForm } from '@/components/sign-up-form'

export default function Page() {
  return (
    <AuthShell mode="sign-up">
      <SignUpForm />
    </AuthShell>
  )
}
