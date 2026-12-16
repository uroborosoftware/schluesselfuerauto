'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import ChatButton from '@/components/ChatButton/ChatButton';
import { withBase } from '@/lib/base';

const ChatAgent = dynamic(() => import('./ChatAgent'), { ssr: false });

/**
 * Which chat the page gets: our own assistant when it is switched on
 * (CHAT_AGENT_ENABLED and ANTHROPIC_API_KEY on the Worker), otherwise the
 * ElevenLabs button as before. Asked at run time, because the layout is
 * rendered into pages that are built and cached ahead.
 */
export default function ChatSlot() {
  const [on, setOn] = useState<boolean | null>(null);

  useEffect(() => {
    let gone = false;
    fetch(withBase('/api/chat'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { on?: unknown } | null) => data?.on === true)
      .catch(() => false)
      .then((value) => {
        if (!gone) setOn(value);
      });
    return () => {
      gone = true;
    };
  }, []);

  if (on === null) return null;
  return on ? <ChatAgent /> : <ChatButton />;
}
