import assert from "node:assert/strict";
import { test } from "node:test";
import { registerHooks } from "node:module";
import { createHookHarness } from "./helpers/hookHarness.mjs";
import { getReadReceiptPositions } from "../src/utils/conversationReads.js";

const root = new URL("../src/hooks/useMessaging.js", import.meta.url).href;
const bridge = { harness: null, messages: null, reads: null, service: null };
globalThis.readFlowTest = bridge;
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL === root) {
      if (specifier === "react") return { url: "mock:read-react", shortCircuit: true };
      if (specifier.endsWith("/apiErrorHelper")) return { url: "mock:read:apiErrorHelper", shortCircuit: true };
      if (specifier.includes("/utils/")) return { url: new URL(`${specifier}.js`, root).href, shortCircuit: true };
      return { url: `mock:read:${specifier}`, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === "mock:read-react") return { format: "module", shortCircuit: true, source: "const b=globalThis.readFlowTest; export const useRef=(...a)=>b.harness.react.useRef(...a); export const useReducer=(...a)=>b.harness.react.useReducer(...a); export const useEffect=(...a)=>b.harness.react.useEffect(...a); export const useCallback=(...a)=>b.harness.react.useCallback(...a);" };
    if (url.startsWith("mock:read:")) {
      let source = "export default () => ({});";
      if (url.endsWith("apiErrorHelper")) source = "export const getErrorMessage=(_,fallback)=>fallback;";
      if (url.endsWith("/friendService")) source = "export default {getFriends: (...a)=>globalThis.readFlowTest.service.getFriends(...a)};";
      if (url.endsWith("/conversationService")) source = "export default new Proxy({}, {get:(_,key)=>(...a)=>globalThis.readFlowTest.service[key](...a)});";
      if (url.endsWith("/ToastContext")) source = "const showToast=value=>globalThis.readFlowTest.toasts?.push(value); export const useToast=()=>({showToast});";
      if (url.endsWith("/useChat")) source = "const b=globalThis.readFlowTest; const subscribeMessages=f=>{b.messages=f;return()=>{b.messages=null}}; const subscribeReads=f=>{b.reads=f;return()=>{b.reads=null}}; const subscribePresence=()=>()=>{}; export default ()=>({subscribeMessages,subscribeReads,subscribePresence});";
      if (url.endsWith("/useConversationTyping")) source = "const typingUsers=[]; export default ()=>({typingUsers});";
      return { format: "module", shortCircuit: true, source };
    }
    return nextLoad(url, context);
  },
});
const { default: useMessaging } = await import(root);
hooks.deregister();

const message = (id) => ({ id, senderId: 12, content: "Cześć", sendAt: `2026-11-16T12:${id}:00Z` });
const receipt = (id) => ({ conversationId: 8, participantId: 1, userId: 2, joinedAt: "2026-11-16T10:00:00Z", leftAt: null, lastReadMessageId: id, lastReadMessageSendAt: message(id).sendAt });

test("SignalR messages and receipts update locally; opening history is the only extra GET; read POSTs are serialized", async () => {
  const calls = [];
  let finishFirstRead;
  bridge.service = {
    async getFriends() { calls.push("friends"); return []; },
    async getConversations() { calls.push("conversations"); return [{ id: 8, name: "Anna", type: "Private", recipientUserId: 12, unreadCount: 0 }]; },
    async getMessages() { calls.push("history"); return { items: [], hasMore: false, readStates: [] }; },
    async markRead(id, messageId) {
      calls.push(`read:${messageId}`);
      if (messageId === 10) return new Promise((resolve) => { finishFirstRead = () => resolve(receipt(10)); });
      return receipt(messageId);
    },
  };
  const harness = bridge.harness = createHookHarness();
  const user = { id: 2 };
  harness.render = () => useMessaging(user);
  await harness.flush();
  assert.deepEqual(calls, ["friends", "conversations"]);
  bridge.messages({ conversationId: 8, message: message(10) });
  await harness.flush();
  assert.equal(harness.result.chatPeople.conversations[0].unreadCount, 1);
  assert.equal(calls.length, 2);
  harness.result.selectChat(harness.result.chatPeople.conversations.find((chat) => chat.id === 8));
  await harness.flush();
  assert.deepEqual(calls, ["friends", "conversations", "history"]);
  const pending = harness.result.markRead(harness.result.thread.items[0]);
  bridge.messages({ conversationId: 8, message: message(11) });
  await harness.flush();
  await harness.result.markRead(harness.result.thread.items.at(-1));
  assert.deepEqual(calls.slice(3), ["read:10"]);
  finishFirstRead();
  await pending;
  await harness.flush();
  assert.deepEqual(calls.slice(3), ["read:10", "read:11"]);
  assert.equal(harness.result.chatPeople.conversations[0].unreadCount, 0);
  bridge.reads({ ...receipt(11), participantId: 2, userId: 13 });
  bridge.reads(receipt(10));
  await harness.flush();
  assert.equal(harness.result.thread.readStates.length, 2);
  assert.equal(harness.result.thread.readStates[0].lastReadMessageId, 11);
  await harness.result.markRead(harness.result.thread.items.at(-1));
  assert.deepEqual(calls, ["friends", "conversations", "history", "read:10", "read:11"]);
  harness.dispose();
  assert.equal(bridge.reads, null);
});

test("a valid read acknowledgement clears the initial unread marker without GET; malformed data reports the contract error", async () => {
  const calls = [];
  bridge.toasts = [];
  let invalid = true;
  bridge.service = {
    async getFriends() { calls.push("friends"); return []; },
    async getConversations() { calls.push("conversations"); return [{ id: 8, name: "Anna", type: "Private", recipientUserId: 12,
      unreadCount: 7, lastMessageId: 20, lastMessageText: "Cześć", lastMessageTime: message(20).sendAt }]; },
    async getMessages() { calls.push("history"); return { items: [message(20)], hasMore: false,
      readStates: [{ ...receipt(20), lastReadMessageId: null, lastReadMessageSendAt: null }] }; },
    async markRead() {
      calls.push("read");
      if (invalid) throw Object.assign(new Error("Serwer zwrócił nieprawidłowe dane odczytu wiadomości."), {
        code: "INVALID_READ_RESPONSE", response: { status: 200 },
      });
      return receipt(20);
    },
  };
  const harness = bridge.harness = createHookHarness();
  const user = { id: 2 };
  harness.render = () => useMessaging(user);
  await harness.flush();
  harness.result.selectChat(harness.result.chatPeople.conversations.find((chat) => chat.id === 8));
  await harness.flush();
  await harness.result.markRead(harness.result.thread.items[0]);
  await harness.flush();
  assert.equal(harness.result.chatPeople.conversations[0].unreadCount, 7);
  assert.equal(bridge.toasts[0].detail, "Serwer zwrócił nieprawidłowe dane odczytu wiadomości.");
  invalid = false;
  await harness.result.markRead(harness.result.thread.items[0]);
  await harness.flush();
  assert.equal(harness.result.chatPeople.conversations[0].unreadCount, 0);
  assert.equal(harness.result.activeChat.unreadCount, 0);
  assert.deepEqual(calls, ["friends", "conversations", "history", "read", "read"]);
  await harness.result.markRead(harness.result.thread.items[0]);
  assert.equal(calls.length, 5);
  harness.dispose();
});

test("an incoming group message updates its sidebar preview and unread marker while another chat stays open", async () => {
  const calls = [];
  bridge.service = {
    async getFriends() { calls.push("friends"); return []; },
    async getConversations() { calls.push("conversations"); return [
      { id: 8, name: "Daro", type: "Private", recipientUserId: 12, unreadCount: 0 },
      { id: 3, name: "Grupa", type: "Group", unreadCount: 0, lastMessageId: 5,
        lastMessageText: "Poprzednia", lastMessageTime: message(10).sendAt },
    ]; },
    async getMessages(id) { calls.push(`history:${id}`); return { items: [], hasMore: false, readStates: [] }; },
  };
  const harness = bridge.harness = createHookHarness();
  const user = { id: 2 };
  harness.render = () => useMessaging(user);
  await harness.flush();
  harness.result.selectChat(harness.result.chatPeople.conversations.find((chat) => chat.id === 8));
  await harness.flush();
  bridge.messages({ conversationId: 3, message: { ...message(15), senderId: 7, senderName: "e", isOwnMessage: false, content: "Nowa wiadomość w grupie" } });
  await harness.flush();
  const group = harness.result.chatPeople.conversations[0];
  assert.equal(group.id, 3);
  assert.equal(group.lastMessage.text, "Nowa wiadomość w grupie");
  assert.equal(group.lastMessage.name, "e");
  assert.equal(group.unreadCount, 1);
  assert.equal(harness.result.activeChat.id, 8);
  assert.deepEqual(calls, ["friends", "conversations", "history:8"]);
  harness.dispose();
});

test("live reader avatar advances on a just-sent message before the sender receives its own message echo", async () => {
  const calls = [];
  let sentBody;
  bridge.service = {
    async getFriends() { calls.push("friends"); return []; },
    async getConversations() { calls.push("conversations"); return [{ id: 8, type: "Private", name: "Anna", recipientUserId: 13 }]; },
    async getMessages() { calls.push("history"); return {
      items: [{ ...message(10), senderId: 2, isOwnMessage: true }], hasMore: false,
      readStates: [{ ...receipt(10), participantId: 3, userId: 13 }],
    }; },
    async sendMessage(body) { calls.push("send"); sentBody = body; return true; },
  };
  const harness = bridge.harness = createHookHarness();
  const user = { id: 2, name: "Admin" };
  harness.render = () => useMessaging(user);
  await harness.flush();
  harness.result.selectChat(harness.result.chatPeople.conversations[0]);
  await harness.flush();
  assert.equal(await harness.result.sendMessage("Nowa wiadomość"), true);
  await harness.flush();
  assert.match(harness.result.thread.items.at(-1).id, /^local:/);
  bridge.reads({ ...receipt(20), userId: 13, participantId: 3,
    lastReadMessageClientMessageId: sentBody.clientMessageId, lastReadMessageSenderId: 2 });
  await harness.flush();
  assert.equal(harness.result.thread.items.at(-1).id, 20);
  assert.deepEqual([...getReadReceiptPositions(harness.result.thread.items, harness.result.thread.readStates, 2).keys()], [20]);
  bridge.messages({ conversationId: 8, message: { ...message(20), senderId: 2, isOwnMessage: true, clientMessageId: sentBody.clientMessageId, content: sentBody.content } });
  await harness.flush();
  assert.equal(harness.result.thread.items.length, 2);
  assert.deepEqual(calls, ["friends", "conversations", "history", "send"]);
  harness.dispose();
});


test("the first message hydrates an unknown conversation and enables replies without reloading the page", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const calls = [];
  let completeMetadata;
  let conversationLoads = 0;
  let sentBody;
  bridge.service = {
    async getFriends() { calls.push("friends"); return []; },
    async getConversations() {
      calls.push("conversations");
      if (++conversationLoads === 1) return [];
      return new Promise((resolve) => { completeMetadata = resolve; });
    },
    async getMessages() { return { items: [message(10)], hasMore: false, readStates: [] }; },
    async sendMessage(body) { calls.push("send"); sentBody = body; return true; },
  };
  const harness = bridge.harness = createHookHarness();
  t.after(() => harness.dispose());
  const user = { id: 2, name: "Admin" };
  harness.render = () => useMessaging(user);
  await harness.flush();

  bridge.messages({ conversationId: 91, message: message(10) });
  await harness.flush();
  const temporary = harness.result.chatPeople.conversations[0];
  assert.equal(temporary.provisional, true);
  assert.equal(temporary.canSendMessages, false);
  harness.result.selectChat(temporary);
  await harness.flush();

  t.mock.timers.tick(150);
  await harness.flush();
  assert.equal(conversationLoads, 2);

  // A newer message arriving during GET must survive the metadata response.
  bridge.messages({ conversationId: 91, message: message(11) });
  await harness.flush();
  completeMetadata([{
    id: 91, type: "Private", name: "Anna", recipientUserId: 12,
    canSendMessages: true, unreadCount: 1,
    lastMessageId: 10, lastMessageSenderName: "Anna",
    lastMessageText: "Cześć", lastMessageTime: message(10).sendAt,
  }]);
  await harness.flush();

  assert.equal(harness.result.activeChat.id, 91);
  assert.equal(harness.result.activeChat.name, "Anna");
  assert.equal(harness.result.activeChat.type, "private");
  assert.equal(harness.result.activeChat.recipientUserId, 12);
  assert.equal(harness.result.activeChat.canSendMessages, true);
  assert.notEqual(harness.result.activeChat.provisional, true);
  assert.deepEqual(harness.result.thread.items.map((item) => item.id), [10, 11]);
  assert.equal(harness.result.chatPeople.conversations[0].lastMessage.id, 11);

  assert.equal(await harness.result.sendMessage("Odpowiedź"), true);
  await harness.flush();
  assert.equal(sentBody.conversationId, 91);
  assert.equal(sentBody.content, "Odpowiedź");

  bridge.messages({ conversationId: 91, message: message(12) });
  await harness.flush();
  t.mock.timers.tick(1000);
  await harness.flush();
  assert.equal(conversationLoads, 2);
  assert.deepEqual(calls, ["friends", "conversations", "conversations", "friends", "send"]);
});

test("a conversation URL opens its accessible thread and follows URL changes", async () => {
  const loads = [];
  bridge.service = {
    async getFriends() { return []; },
    async getConversations() { return [{ id: 8, relatedOfferId: 91, type: "Group" }, { id: 9, type: "Private" }]; },
    async getMessages(id) {
      loads.push(id);
      return { items: [], hasMore: false, readStates: [] };
    },
  };
  const harness = bridge.harness = createHookHarness();
  const user = { id: 2 };
  let conversationId = "8";
  harness.render = () => useMessaging(user, { conversationId });
  try {
    await harness.flush();
    assert.equal(harness.result.activeChat.id, 8);
    for (const [routeId, expectedId] of [["9", 9], ["8", 8], ["91", null], [undefined, null]]) {
      conversationId = routeId;
      harness.invalidate();
      await harness.flush();
      assert.equal(harness.result.activeChat?.id ?? null, expectedId);
    }
    assert.deepEqual(loads, [8, 9]);
  } finally {
    harness.dispose();
  }
});
