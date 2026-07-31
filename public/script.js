document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('chat-form');
  const input = document.getElementById('user-input');
  const chatBox = document.getElementById('chat-box');
  const submitButton = form ? form.querySelector('.send-button') : null;
  const attachBtn = document.getElementById('attach-btn');
  const imageInput = document.getElementById('image-input');
  const imagePreview = document.getElementById('image-preview');
  const previewImg = document.getElementById('preview-img');
  const removeImageBtn = document.getElementById('remove-image');

  const conversation = [];
  let selectedImage = null;

  if (!form || !input || !chatBox) {
    console.error('Required chat elements missing in DOM.');
    return;
  }

  attachBtn.addEventListener('click', () => imageInput.click());

  imageInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      selectedImage = file;
      const reader = new FileReader();
      reader.onload = (e) => {
        previewImg.src = e.target.result;
        imagePreview.style.display = 'flex';
      };
      reader.readAsDataURL(file);
    }
  });

  removeImageBtn.addEventListener('click', () => {
    selectedImage = null;
    imageInput.value = '';
    imagePreview.style.display = 'none';
    previewImg.src = '';
  });

  form.addEventListener('submit', async function (e) {
    e.preventDefault();

    const userMessage = input.value.trim();
    if (!userMessage && !selectedImage) return;

    input.value = '';
    input.disabled = true;
    if (submitButton) submitButton.disabled = true;

    if (selectedImage) {
      appendMessageWithImage('user', userMessage, previewImg.src);
      conversation.push({ role: 'user', text: userMessage || 'Analisis gambar ini' });
    } else {
      appendMessage('user', userMessage);
      conversation.push({ role: 'user', text: userMessage });
    }

    const botMessageElement = appendTypingIndicator();

    try {
      let response;
      if (selectedImage) {
        const formData = new FormData();
        formData.append('image', selectedImage);
        formData.append('prompt', userMessage || 'Analisis gambar ini dan jelaskan struktur belanja atau keuangan yang ada di dalamnya. Berikan ringkasan pemasukan dan pengeluaran jika ada.');

        response = await fetch('/api/chat-with-image', {
          method: 'POST',
          body: formData,
        });
      } else {
        response = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ conversation }),
        });
      }

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const data = await response.json();

      if (data && typeof data.result === 'string' && data.result.trim() !== '') {
        updateMessageText(botMessageElement, data.result);
        conversation.push({ role: 'model', text: data.result });
      } else {
        updateMessageText(botMessageElement, 'Maaf, tidak ada respons yang diterima.');
        conversation.pop();
      }
    } catch (error) {
      console.error('Error sending message:', error);
      updateMessageText(botMessageElement, 'Gagal mendapatkan respons dari server.');
      conversation.pop();
    } finally {
      selectedImage = null;
      imageInput.value = '';
      imagePreview.style.display = 'none';
      previewImg.src = '';
      input.disabled = false;
      if (submitButton) submitButton.disabled = false;
      input.focus();
    }
  });

  function appendMessage(role, text) {
    const wrapper = document.createElement('div');
    wrapper.className = `message-row ${role}`;

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    bubble.textContent = text;

    const time = document.createElement('div');
    time.className = 'message-time';
    time.textContent = getCurrentTime();

    wrapper.appendChild(bubble);
    wrapper.appendChild(time);

    chatBox.appendChild(wrapper);
    chatBox.scrollTop = chatBox.scrollHeight;

    return bubble;
  }

  function appendMessageWithImage(role, text, imageSrc) {
    const wrapper = document.createElement('div');
    wrapper.className = `message-row ${role}`;

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';

    if (text) {
      const textEl = document.createElement('div');
      textEl.textContent = text;
      bubble.appendChild(textEl);
    }

    if (imageSrc) {
      const img = document.createElement('img');
      img.src = imageSrc;
      img.className = 'message-image';
      bubble.appendChild(img);
    }

    const time = document.createElement('div');
    time.className = 'message-time';
    time.textContent = getCurrentTime();

    wrapper.appendChild(bubble);
    wrapper.appendChild(time);

    chatBox.appendChild(wrapper);
    chatBox.scrollTop = chatBox.scrollHeight;

    return bubble;
  }

  function appendTypingIndicator() {
    const wrapper = document.createElement('div');
    wrapper.className = 'message-row bot';

    const bubble = document.createElement('div');
    bubble.className = 'typing-indicator';
    bubble.innerHTML = '<span></span><span></span><span></span>';

    wrapper.appendChild(bubble);
    chatBox.appendChild(wrapper);
    chatBox.scrollTop = chatBox.scrollHeight;

    return bubble;
  }

  function updateMessageText(element, text) {
    if (!element) return;

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    bubble.textContent = text;

    element.replaceWith(bubble);
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  function getCurrentTime() {
    const now = new Date();
    return now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  }
});
