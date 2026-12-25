import { SITE } from '@/lib/site';
import LegalPage from '@/components/LegalPage';

export const metadata = { title: 'Privacy Policy' };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="20 December 2026"
      sections={[
        ['Information we collect', 'We collect your name, email, phone number, pickup addresses and the details of your collection requests. Payment card details are handled entirely by Stripe and never stored on our servers.'],
        ['How we use it', 'Your information is used to schedule and perform pickups, calculate fees, process payments, send in-app notifications and produce recycling reports.'],
        ['Sharing', 'Your name, phone and pickup address are shared only with the operator assigned to your request. We never sell personal data.'],
        ['AI assistant', 'Messages sent to EcoBot are processed by Google Gemini to generate replies. Do not share sensitive personal information in the chat.'],
        ['Security', 'Passwords are hashed, API access requires signed short-lived tokens and all traffic is encrypted over HTTPS.'],
        ['Your rights', `You can view and update your profile at any time. To delete your account contact ${SITE.email}.`],
      ]}
    />
  );
}
