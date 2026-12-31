// User-side chat widget
window.addEventListener('DOMContentLoaded', () => {
  if (!window.SC) return;
  const vid = localStorage.getItem('sc_vid_new') || (() => {
    const v = crypto.randomUUID ? crypto.randomUUID() : Date.now()+'-'+Math.random().toString(36).slice(2);
    localStorage.setItem('sc_vid_new', v);
    return v;
  })();

  const btn = document.createElement('button');
  btn.textContent = '💬';
  btn.style.cssText = 'position:fixed;bottom:20px;right:20px;width:56px;height:56px;border-radius:50%;background:#6a1b9a;color:#fff;border:none;font-size:24px;cursor:pointer;z-index:9999;box-shadow:0 4px 12px rgba(0,0,0,0.3)';
  btn.onclick = () => toggleChat();
  document.body.appendChild(btn);

  function toggleChat() {
    let box = document.getElementById('scChatBox');
    if (box) { box.remove(); return; }
    box = document.createElement('div');
    box.id = 'scChatBox';
    box.style.cssText = 'position:fixed;bottom:90px;right:20px;width:320px;height:400px;background:#fff;border-radius:12px;box-shadow:0 4px 20px rgba(0,0,0,0.3);z-index:9999;display:flex;flex-direction:column;overflow:hidden';
    box.innerHTML = `
      <div style="background:#6a1b9a;color:#fff;padding:12px;font-weight:bold;display:flex;justify-content:space-between">
        <span>💬 Chat with Admin</span>
        <span onclick="document.getElementById('scChatBox').remove()" style="cursor:pointer">✕</span>
      </div>
      <div id="scChatMsgs" style="flex:1;overflow-y:auto;padding:10px"></div>
      <div style="display:flex;padding:8px;border-top:1px solid #eee">
        <input id="scChatInput" type="text" placeholder="Type message..." style="flex:1;padding:8px;border:1px solid #ddd;border-radius:6px">
        <button id="scChatSend" style="margin-left:8px;padding:8px 16px;background:#6a1b9a;color:#fff;border:none;border-radius:6px;cursor:pointer">Send</button>
      </div>
    `;
    document.body.appendChild(box);
    loadChats();

    document.getElementById('scChatSend').onclick = async () => {
      const inp = document.getElementById('scChatInput');
      const text = inp.value.trim();
      if (!text) return;
      await window.SC.sendMessage(vid, 'user', text);
      inp.value = '';
      await loadChats();
    };
  }

  async function loadChats() {
    const box = document.getElementById('scChatMsgs');
    if (!box) return;
    try {
      const chats = await window.SC.getChats(vid);
      let html = '';
      chats.forEach(c => {
        const isMe = c.from === 'user';
        html += `<div style="margin:6px 0;padding:8px 12px;border-radius:10px;max-width:75%;${isMe ? 'background:#6a1b9a;color:#fff;margin-left:auto' : 'background:#e0e0e0'}">${c.text}</div>`;
      });
      box.innerHTML = html || '<p style="color:#666;text-align:center">कोई message नहीं</p>';
      box.scrollTop = box.scrollHeight;
    } catch(e) { box.innerHTML = '<p style="color:red">Error: '+e.message+'</p>'; }
  }
});
