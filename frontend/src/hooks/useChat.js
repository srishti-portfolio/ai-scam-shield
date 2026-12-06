import { startTransition, useEffect, useRef, useState } from 'react';
import { assistantApi, conversationsApi } from '../api/services.js';

const NEW_CHAT = Object.freeze({ id: null, messages: [], status: 'ready', error: null });

/**
 * The messages of one saved conversation (or of a new, unsaved one when
 * `conversationId` is undefined), and a way to ask the next question.
 *
 * @param {string | undefined} conversationId
 * @param {{
 *   onSaved: (conversation: object) => void,   // after every answer
 *   onCreated: (conversation: object) => void  // when a new chat gets its id
 * }} callbacks
 */
export function useChat(conversationId, { onSaved, onCreated }) {
  const [chat, setChat] = useState(NEW_CHAT);
  // The question awaiting an answer and the last failure each remember their
  // chat, so switching chats never shows them in the wrong one.
  const [pending, setPending] = useState(null);
  const [sendFailure, setSendFailure] = useState(null);
  const activeIdRef = useRef(conversationId);

  useEffect(() => {
    activeIdRef.current = conversationId;
  }, [conversationId]);

  useEffect(() => {
    // Nothing to load for a new chat, or when its messages are already here
    // (for example a chat that was just created on this page).
    if (!conversationId || chat.id === conversationId) return undefined;

    const controller = new AbortController();
    conversationsApi
      .get(conversationId, { signal: controller.signal })
      .then(({ messages }) =>
        setChat({ id: conversationId, messages, status: 'ready', error: null }),
      )
      .catch((error) => {
        if (!controller.signal.aborted) {
          setChat({ id: conversationId, messages: [], status: 'error', error: error.message });
        }
      });
    return () => controller.abort();
  }, [conversationId, chat.id]);

  const belongsHere = (item) => item !== null && item.conversationId === conversationId;
  const isCurrent = chat.id === (conversationId ?? null);
  const current = isCurrent ? chat : { ...NEW_CHAT, status: conversationId ? 'loading' : 'ready' };

  /**
   * @param {string} question
   * @returns {Promise<boolean>} false when the question could not be answered
   */
  async function send(question) {
    const askedIn = conversationId;
    setPending({ conversationId: askedIn, question });
    setSendFailure(null);

    let reply;
    try {
      reply = await assistantApi.chat({ message: question, conversationId: askedIn });
    } catch (error) {
      setPending(null);
      setSendFailure({ conversationId: askedIn, message: error.message });
      return false;
    }

    const { conversation, messages } = reply;
    onSaved(conversation);
    // One transition, so the answer and the move to the new chat's address
    // appear together instead of flashing an empty chat in between.
    startTransition(() => {
      setPending(null);
      if (activeIdRef.current !== askedIn) return;
      setChat((previous) => ({
        id: conversation.id,
        messages: [...(askedIn && previous.id === askedIn ? previous.messages : []), ...messages],
        status: 'ready',
        error: null,
      }));
      if (!askedIn) onCreated(conversation);
    });
    return true;
  }

  return {
    messages: current.messages,
    status: current.status,
    loadError: current.error,
    pendingQuestion: belongsHere(pending) ? pending.question : null,
    isSending: pending !== null,
    sendError: belongsHere(sendFailure) ? sendFailure.message : null,
    send,
  };
}
