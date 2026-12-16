'use client';

import { useEffect, useState } from 'react';
import ChatButton from '@/components/ChatButton/ChatButton';
import { withBase } from '@/lib/base';
import { CHAT_EMBED, CHAT_TRACK_EVENT } from '@/lib/chat/embed';
import { track } from '@/lib/track';

const SCRIPT_ID = 'as24-chat-embed';

/**
 * Which chat the page gets: our own assistant when it is switched on
 * (CHAT_AGENT_ENABLED and ANTHROPIC_API_KEY on the Worker), otherwise the
 * ElevenLabs button as before. Asked at run time, because the layout is
 * rendered into pages that are built and cached ahead.
 *
 * The assistant's window is public/embed/as24-chat.js, the German version of
 * the script the Dutch shop uses. It talks to this shop only: /api/chat and
 * /api/chat/contact.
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

  useEffect(() => {
    if (!on) return;
    // The window's events go through the shop's own track(), so host and consent rules apply to them too.
    const onTrack = (e: Event) => {
      const { name, params } = (e as CustomEvent<{ name: string; params: Record<string, unknown> }>).detail;
      track(name, params);
    };
    window.addEventListener(CHAT_TRACK_EVENT, onTrack);
    if (!document.getElementById(SCRIPT_ID)) {
      const s = document.createElement('script');
      s.id = SCRIPT_ID;
      s.src = withBase('/embed/as24-chat.js');
      s.async = true;
      s.dataset.teaser = '';
      s.dataset.config = JSON.stringify(CHAT_EMBED);
      document.body.appendChild(s);
    }
    return () => window.removeEventListener(CHAT_TRACK_EVENT, onTrack);
  }, [on]);

  return on === false ? <ChatButton /> : null;
}
