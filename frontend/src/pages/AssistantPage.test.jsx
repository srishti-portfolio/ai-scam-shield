import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client.js';
import { assistantApi, conversationsApi } from '../api/services.js';
import { SUGGESTED_QUESTIONS } from '../constants.js';
import { rejectWith, renderWithProviders } from '../test/helpers.jsx';
import AssistantPage from './AssistantPage.jsx';

vi.mock('../api/services.js', () => ({
  assistantApi: { chat: vi.fn() },
  conversationsApi: { list: vi.fn(), get: vi.fn(), remove: vi.fn() },
}));

const NOW = '2026-12-06T09:00:00.000Z';
const saved = (id, title) => ({ id, title, createdAt: NOW, updatedAt: NOW });
const message = (id, role, text) => ({ id, role, text, createdAt: NOW });
const exchange = (conversation, question, answer, firstId = 1) => ({
  conversation,
  messages: [
    message(String(firstId), 'user', question),
    message(String(firstId + 1), 'model', answer),
  ],
});

const input = () => screen.getByRole('textbox', { name: 'Your question' });
const sidebar = () => screen.getByRole('navigation', { name: 'Your conversations' });

function renderPage(route = '/assistant') {
  return renderWithProviders(
    <Routes>
      <Route path="/assistant/:conversationId?" element={<AssistantPage />} />
    </Routes>,
    { route },
  );
}

beforeEach(() => {
  vi.mocked(assistantApi.chat).mockReset();
  vi.mocked(conversationsApi.list).mockReset().mockResolvedValue({ items: [] });
  vi.mocked(conversationsApi.get).mockReset();
  vi.mocked(conversationsApi.remove).mockReset().mockResolvedValue(null);
});

describe('AssistantPage', () => {
  it('offers a new conversation, suggested questions and the saved chats list', async () => {
    renderPage();
    expect(document.title).toBe('AI Assistant · AI Scam Shield');
    expect(screen.getByRole('heading', { level: 1, name: 'AI Assistant' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /\?$/ })).toHaveLength(SUGGESTED_QUESTIONS.length);
    expect(screen.getByTestId('cyber-strip')).toHaveClass('cyber-strip--top');
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();

    const nav = sidebar();
    expect(within(nav).getByRole('link', { name: 'New conversation' })).toHaveAttribute(
      'href',
      '/assistant',
    );
    expect(within(nav).getByRole('heading', { name: 'Recent chats' })).toBeInTheDocument();
    expect(await within(nav).findByText(/No saved chats yet/)).toBeInTheDocument();
  });

  it('starts a saved conversation with a generated name from a suggested question', async () => {
    const user = userEvent.setup();
    let finish;
    assistantApi.chat.mockImplementation(() => new Promise((resolve) => (finish = resolve)));
    renderPage();
    await within(sidebar()).findByText(/No saved chats yet/);

    await user.click(screen.getByRole('button', { name: SUGGESTED_QUESTIONS[0] }));
    expect(assistantApi.chat).toHaveBeenCalledWith({
      message: SUGGESTED_QUESTIONS[0],
      conversationId: undefined,
    });
    expect(screen.getByText('The assistant is writing an answer…')).toBeInTheDocument();
    expect(within(screen.getByRole('log')).getByText(SUGGESTED_QUESTIONS[0])).toBeInTheDocument();

    finish(
      exchange(saved('c-new', 'Spotting phishing emails'), SUGGESTED_QUESTIONS[0], 'Check it.'),
    );
    const log = screen.getByRole('log', { name: 'Messages' });
    expect(await within(log).findByText('Check it.')).toBeInTheDocument();
    expect(within(log).getByText('Shield')).toBeInTheDocument();

    const link = within(sidebar()).getByRole('link', { name: /Spotting phishing emails/ });
    expect(link).toHaveAttribute('href', '/assistant/c-new');
    await waitFor(() => expect(link).toHaveAttribute('aria-current', 'page'));
    expect(document.title).toBe('Spotting phishing emails · AI Assistant · AI Scam Shield');
    expect(conversationsApi.get).not.toHaveBeenCalled();
    expect(input()).toHaveFocus();
  });

  it('continues the same conversation, with Enter to send and Shift+Enter for new lines', async () => {
    const user = userEvent.setup();
    const conversation = saved('c1', 'Bank call');
    assistantApi.chat.mockResolvedValueOnce(
      exchange(conversation, 'First line\nsecond line', 'First answer'),
    );
    renderPage();

    await user.type(input(), 'First line{Shift>}{Enter}{/Shift}second line');
    expect(input()).toHaveValue('First line\nsecond line');
    await user.keyboard('{Enter}');
    await screen.findByText('First answer');
    expect(input()).toHaveValue('');

    assistantApi.chat.mockResolvedValueOnce(exchange(conversation, 'Follow up', 'Second', 3));
    await user.type(input(), 'Follow up');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await screen.findByText('Second');

    expect(assistantApi.chat).toHaveBeenLastCalledWith({
      message: 'Follow up',
      conversationId: 'c1',
    });
    expect(within(screen.getByRole('log')).getAllByRole('listitem')).toHaveLength(4);
    expect(within(sidebar()).getAllByRole('link', { name: /Bank call/ })).toHaveLength(1);
  });

  it('reopens a saved conversation from the list', async () => {
    const user = userEvent.setup();
    conversationsApi.list.mockResolvedValue({
      items: [saved('c1', 'Fake job offer'), saved('c2', 'OTP call')],
    });
    let open;
    conversationsApi.get.mockImplementation(() => new Promise((resolve) => (open = resolve)));
    renderPage();

    await user.click(await within(sidebar()).findByRole('link', { name: /OTP call/ }));
    expect(screen.getByText('Opening the conversation…')).toBeInTheDocument();
    open({
      conversation: saved('c2', 'OTP call'),
      messages: [message('1', 'user', 'They want my OTP'), message('2', 'model', 'Hang up.')],
    });
    expect(await screen.findByText('Hang up.')).toBeInTheDocument();
    expect(conversationsApi.get).toHaveBeenCalledWith('c2', expect.anything());
    expect(screen.getByRole('region', { name: 'OTP call' })).toBeInTheDocument();
  });

  it('explains when a conversation cannot be opened', async () => {
    conversationsApi.get.mockImplementation(
      rejectWith(new ApiError(404, 'Conversation not found.')),
    );
    renderPage('/assistant/8a6e0804-2bd0-4672-b79d-d97027f9071a');

    expect(await screen.findByRole('alert')).toHaveTextContent('Conversation not found.');
    expect(screen.getByRole('link', { name: 'Start a new conversation' })).toHaveAttribute(
      'href',
      '/assistant',
    );
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  });

  it('keeps the question when the assistant is unavailable', async () => {
    const user = userEvent.setup();
    assistantApi.chat.mockImplementation(rejectWith(new ApiError(503, 'Assistant unavailable.')));
    renderPage();

    await user.type(input(), 'Hello{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent('Assistant unavailable.');
    expect(input()).toHaveValue('Hello');
    expect(screen.queryByRole('log')).not.toBeInTheDocument();
  });

  it('ignores empty questions', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.type(input(), '   {Enter}');
    expect(assistantApi.chat).not.toHaveBeenCalled();
  });

  it('deletes the open conversation and goes back to a new one', async () => {
    const user = userEvent.setup();
    conversationsApi.list.mockResolvedValue({ items: [saved('c1', 'Lottery win')] });
    conversationsApi.get.mockResolvedValue({
      conversation: saved('c1', 'Lottery win'),
      messages: [message('1', 'user', 'Did I win?'), message('2', 'model', 'No.')],
    });
    renderPage('/assistant/c1');
    await screen.findByText('No.');

    await user.click(screen.getByRole('button', { name: 'Delete chat “Lottery win”' }));
    expect(conversationsApi.remove).toHaveBeenCalledWith('c1');
    expect(await screen.findByRole('heading', { name: 'Try asking' })).toBeInTheDocument();
    expect(within(sidebar()).queryByRole('link', { name: /Lottery win/ })).not.toBeInTheDocument();
  });

  it('deletes another conversation without leaving the open one', async () => {
    const user = userEvent.setup();
    conversationsApi.list.mockResolvedValue({
      items: [saved('c1', 'Open chat'), saved('c2', 'Old chat')],
    });
    conversationsApi.get.mockResolvedValue({
      conversation: saved('c1', 'Open chat'),
      messages: [message('1', 'user', 'Hi'), message('2', 'model', 'Hello.')],
    });
    renderPage('/assistant/c1');
    await screen.findByText('Hello.');

    await user.click(await screen.findByRole('button', { name: 'Delete chat “Old chat”' }));
    await waitFor(() => expect(within(sidebar()).queryByText('Old chat')).not.toBeInTheDocument());
    expect(screen.getByText('Hello.')).toBeInTheDocument();
  });
});
