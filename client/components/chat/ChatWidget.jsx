'use client';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RiRobot2Line } from 'react-icons/ri';
import { FiX } from 'react-icons/fi';
import ChatPanel from './ChatPanel';

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed bottom-5 right-5 z-50">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-16 right-0 flex h-[520px] max-h-[75vh] w-[370px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-2xl"
          >
            <div className="flex items-center justify-between bg-neutral px-4 py-3 text-neutral-content">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-white"><RiRobot2Line /></span>
                <div>
                  <p className="text-sm font-semibold text-white">EcoBot</p>
                  <p className="text-[11px] text-neutral-content/70">AI recycling assistant</p>
                </div>
              </div>
              <button className="btn btn-circle btn-ghost btn-sm text-white" onClick={() => setOpen(false)} aria-label="Close chat"><FiX /></button>
            </div>
            <ChatPanel className="min-h-0 flex-1" />
          </motion.div>
        )}
      </AnimatePresence>
      <button
        onClick={() => setOpen((o) => !o)}
        className="btn btn-circle btn-primary btn-lg shadow-lg shadow-primary/30"
        aria-label={open ? 'Close AI assistant' : 'Open AI assistant'}
      >
        {open ? <FiX className="text-2xl" /> : <RiRobot2Line className="text-2xl" />}
      </button>
    </div>
  );
}
