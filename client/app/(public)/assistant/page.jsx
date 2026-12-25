import ChatPanel from '@/components/chat/ChatPanel';
import { RiRobot2Line } from 'react-icons/ri';

export const metadata = { title: 'AI Recycling Assistant' };

export default function AssistantPage() {
  return (
    <section className="section bg-leaf-pattern">
      <div className="container-x max-w-3xl">
        <div className="text-center">
          <span className="eyebrow"><RiRobot2Line /> AI powered</span>
          <h1 className="mt-4 text-4xl font-extrabold text-neutral">Ask EcoBot anything about recycling</h1>
          <p className="mx-auto mt-3 max-w-xl text-base-content/70">
            Find the right waste category, learn how materials are recycled, get waste-reduction tips or help with booking a pickup.
          </p>
        </div>
        <div className="card-soft mt-8 overflow-hidden shadow-lg">
          <ChatPanel className="h-[560px] max-h-[70vh]" />
        </div>
        <p className="mt-3 text-center text-xs text-base-content/50">EcoBot gives general guidance and has no access to your account, requests or payments.</p>
      </div>
    </section>
  );
}
