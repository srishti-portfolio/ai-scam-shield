import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ConversationList } from '../components/ConversationList.jsx';
import { CyberStrip } from '../components/Decorations.jsx';
import { FormAlert } from '../components/FormAlert.jsx';
import { FormattedText } from '../components/FormattedText.jsx';
import { SendIcon, ShieldIcon } from '../components/icons.jsx';
import { Skeleton, SkeletonGroup } from '../components/Skeleton.jsx';
import { LIMITS, SUGGESTED_QUESTIONS } from '../constants.js';
import { useChat } from '../hooks/useChat.js';
import { useConversations } from '../hooks/useConversations.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

function Suggestions({ onPick }) {
  return (
    <div className="chat__intro">
      <h2 className="chat__intro-title">Try asking</h2>
      <ul className="suggestions">
        {SUGGESTED_QUESTIONS.map((question) => (
          <li key={question}>
            <button type="button" className="suggestion" onClick={() => onPick(question)}>
              {question}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MessageLog({ messages }) {
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [messages.length]);

  return (
    <>
      <ol className="chat__log" role="log" aria-live="polite" aria-label="Messages">
        {messages.map(({ id, role, text }) => (
          <li key={id} className={`chat-message chat-message--${role}`}>
            <span className="chat-message__author">
              {role === 'model' && <ShieldIcon size={16} />}
              {role === 'user' ? 'You' : 'Shield'}
            </span>
            <FormattedText text={text} />
          </li>
        ))}
      </ol>
      <div ref={endRef} />
    </>
  );
}

function ConversationLoading() {
  return (
    <SkeletonGroup label="Opening the conversation…" className="chat__loading">
      <Skeleton width="55%" height="3rem" />
      <Skeleton width="80%" height="5rem" />
      <Skeleton width="45%" height="3rem" />
    </SkeletonGroup>
  );
}

function ChatBody({ chat, onPick }) {
  if (chat.status === 'loading') return <ConversationLoading />;
  if (chat.status === 'error') {
    return (
      <div className="chat__missing">
        <FormAlert message={chat.loadError} />
        <Link to="/assistant" className="link-button">
          Start a new conversation
        </Link>
      </div>
    );
  }

  const shown = chat.pendingQuestion
    ? [...chat.messages, { id: 'pending', role: 'user', text: chat.pendingQuestion }]
    : chat.messages;
  return shown.length === 0 ? <Suggestions onPick={onPick} /> : <MessageLog messages={shown} />;
}

export default function AssistantPage() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const conversations = useConversations();
  const chat = useChat(conversationId, {
    onSaved: conversations.touch,
    onCreated: (conversation) => navigate(`/assistant/${conversation.id}`, { replace: true }),
  });
  const [draft, setDraft] = useState('');
  const inputRef = useRef(null);
  const inputId = useId();

  const activeTitle = conversations.items.find((item) => item.id === conversationId)?.title;
  useDocumentTitle(activeTitle ? `${activeTitle} · AI Assistant` : 'AI Assistant');

  async function ask(question) {
    const text = question.trim();
    if (!text || chat.isSending || chat.status !== 'ready') return;
    setDraft('');
    const answered = await chat.send(text);
    if (!answered) setDraft(text);
    inputRef.current?.focus();
  }

  async function deleteConversation(id) {
    await conversations.remove(id);
    if (id === conversationId) navigate('/assistant');
  }

  return (
    <div className="page page--assistant">
      <CyberStrip placement="top" />
      <header className="page-header">
        <p className="eyebrow">Ask anything about staying safe online</p>
        <h1>AI Assistant</h1>
        <p className="page-header__lead">
          Ask about scams, suspicious calls, passwords or privacy. Every conversation is saved, so
          you can come back to it later.
        </p>
      </header>

      <div className="assistant-layout">
        <ConversationList
          items={conversations.items}
          status={conversations.status}
          error={conversations.error}
          onDelete={deleteConversation}
        />

        <section className="card chat" aria-label={activeTitle ?? 'New conversation'}>
          <ChatBody chat={chat} onPick={ask} />

          {chat.pendingQuestion && (
            <SkeletonGroup label="The assistant is writing an answer…" className="chat__typing">
              <Skeleton width="70%" />
              <Skeleton width="45%" />
            </SkeletonGroup>
          )}
          <FormAlert message={chat.sendError} />

          <form
            className="chat__composer"
            onSubmit={(event) => {
              event.preventDefault();
              ask(draft);
            }}
          >
            <label htmlFor={inputId} className="visually-hidden">
              Your question
            </label>
            <textarea
              id={inputId}
              ref={inputRef}
              rows={2}
              value={draft}
              maxLength={LIMITS.chatMessageMaxLength}
              placeholder="Ask about a scam, a message or staying safe… (Enter to send, Shift+Enter for a new line)"
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  ask(draft);
                }
              }}
            />
            <button
              type="submit"
              className="button button--primary"
              disabled={chat.isSending || chat.status !== 'ready' || !draft.trim()}
            >
              <SendIcon size={18} />
              Send
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
