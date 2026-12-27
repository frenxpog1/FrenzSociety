import { LINE_SECONDS } from './dialogue.js';

// Also embedded in the hosted practice game. Keep this factory self-contained.
export function createJournal(lineSeconds) {
  let list, newest, activeRow, activeStory;

  function add(parent, tag, text) {
    const node = (parent.ownerDocument || document).createElement(tag);
    if (text != null) node.textContent = text;
    parent.appendChild(node);
    return node;
  }

  function appendLine(parent, line, compact) {
    const row = add(parent, 'p');
    add(row, 'strong', line.speaker + (compact ? ': ' : ''));
    add(row, 'span', line.text);
  }

  // Only the two live transcript nodes need updates. Never put a future
  // reply in the DOM, even inside a collapsed disclosure.
  function reveal(state, view) {
    if (!view) return;
    const live = state.activeChat === view.chat;
    const count = live ? Math.min(view.lines.length,
      1 + Math.floor(((state.activitySeconds || 0) - view.chat.startedAt) / lineSeconds))
      : view.lines.length;
    while (view.shown < count) appendLine(view.parent, view.lines[view.shown++], view.compact);
    if (live) return view;
    view.stamp.textContent = view.label;
  }

  function mount(state, parent, stamp, lines, live, compact) {
    if (!live) {
      for (const line of lines) appendLine(parent, line, compact);
      return;
    }
    const label = stamp.textContent;
    stamp.textContent = label + ' · In progress';
    return reveal(state, { parent, stamp, label, lines, compact, shown: 0, chat: state.activeChat });
  }

  function exchange(state, moment, details, stamp) {
    const live = state.activeChat && moment.id === state.activeChat.id;
    // A new card can mount before the previous chat's final frame.
    if (live && activeStory && activeStory.chat !== state.activeChat) reveal(state, activeStory);
    const view = mount(state, details, stamp, moment.lines, live, false);
    if (live) activeStory = view;
  }

  function chats(state, container) {
    if (list === container && newest === state.conversations[0] && list.children.length) {
      activeRow = reveal(state, activeRow);
      return;
    }
    list = container;
    newest = state.conversations[0];
    activeRow = null;
    list.replaceChildren();
    if (!newest) {
      add(list, 'div', 'People will talk here when they meet during free time.').className = 'conversation empty';
      return;
    }
    // Older saves have no moment IDs on Chats. The newest transcript is
    // written before playback, and its lines are copied on save/load.
    const playing = state.activeChat?.lines;
    state.conversations.forEach((entry, index) => {
      const item = add(list, 'article');
      item.className = 'conversation';
      const stamp = add(item, 'span', entry.stamp + ' · ' + entry.people);
      const live = index === 0 && playing?.length === entry.lines.length &&
        playing.every((line, i) => line.speaker === entry.lines[i].speaker && line.text === entry.lines[i].text);
      const view = mount(state, item, stamp, entry.lines, live, true);
      if (live) activeRow = view;
    });
  }

  function update(state) {
    // A boarding conversation can begin between full UI renders.
    if (list && newest !== state.conversations[0]) chats(state, list);
    activeRow = reveal(state, activeRow);
    activeStory = reveal(state, activeStory);
  }

  return { chats, exchange, update };
}

export const journal = createJournal(LINE_SECONDS);
