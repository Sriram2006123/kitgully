/* Local file routing. Only known tools with a synchronous drop zone can receive files. */
(() => {
  'use strict';

  function suggest(files) {
    const many = files.length > 1;
    const all = regex => files.every(file => regex.test(file.name));
    const tools = [];
    if (all(/\.pdf$/i)) {
      if (!many) tools.push('compress-pdf', 'pdf-to-target-size', 'split-pdf', 'organize-pdf', 'pdf-to-text');
      tools.push('merge-pdf');
    } else if (all(/\.(png|jpe?g|webp|gif|bmp|avif)$/i)) {
      tools.push('image-compressor', 'image-resizer', 'image-converter');
      if (files.every(file => file.type.startsWith('image/'))) tools.push('images-to-pdf');
      if (!many) tools.push('crop-image');
      tools.push('ai-background-remover');
    } else if (!many && all(/\.(wav|mp3|ogg|m4a|flac|aac|opus|webm|mp4|mov)$/i)) {
      tools.push('audio-converter', 'audio-trimmer', 'volume-booster');
    } else if (all(/\.(txt|md|csv|json|log|html|xml|sql)$/i)) {
      tools.push(many ? 'text-file-merger' : 'text-encoding-converter');
    } else if (!many && all(/\.(zip|jar|epub|docx|xlsx|pptx)$/i)) {
      tools.push('zip-extractor');
    }
    if (!many) tools.push('file-info-viewer');
    tools.push('zip-file-creator', 'batch-file-renamer', 'file-type-detector');
    return tools.map(TB.get).filter(Boolean).slice(0, 6);
  }

  function openTool(slug, files) {
    const hash = '#/t/' + slug;
    // The app's hashchange listener renders the selected tool before this one runs.
    window.addEventListener('hashchange', () => {
      if (location.hash !== hash) return;
      const field = document.querySelector('#toolBody .drop input[type="file"]');
      try {
        if (field && (files.length === 1 || field.multiple)) {
          const transfer = new DataTransfer();
          for (const file of files) transfer.items.add(file);
          field.files = transfer.files;
          if (field.files.length === files.length) {
            field.dispatchEvent(new Event('change', { bubbles: true }));
            return;
          }
        }
      } catch { /* Some embedded browsers require a second manual selection. */ }
      const hint = document.createElement('p');
      hint.className = 'note';
      hint.textContent = 'Please select your file again in this tool.';
      document.querySelector('#toolBody')?.prepend(hint);
    }, { once: true });
    location.hash = hash;
  }

  function suggestDialog(files, button) {
    if (!files.length || !button.isConnected) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'kg-picker';
    dialog.setAttribute('aria-labelledby', 'kg-picker-title');
    dialog.setAttribute('aria-describedby', 'kg-picker-files');
    const options = suggest(files);
    dialog.innerHTML = `
      <header><h2 id="kg-picker-title">Choose a tool</h2>
        <button type="button" aria-label="Close file options">×</button></header>
      <p id="kg-picker-files"></p>
      <div class="kg-actions">${options.map(t => `
        <button type="button" data-slug="${U.esc(t.slug)}">
          ${ico(t.icon, 1.8)}${U.esc(t.name)}<span aria-hidden="true">↗</span>
        </button>`).join('')}</div>
      <small>Files stay on your device.</small>`;
    dialog.querySelector('p').textContent = files.length > 1
      ? files.length + ' files, including ' + files[0].name : files[0].name;
    document.body.append(dialog);
    dialog.addEventListener('click', e => {
      const action = e.target.closest('button');
      if (!action) {
        const r = dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
        return;
      }
      dialog.close();
      if (action.dataset.slug) openTool(action.dataset.slug, files);
    });
    const leave = () => dialog.close();
    window.addEventListener('hashchange', leave, { once: true });
    dialog.onclose = () => {
      window.removeEventListener('hashchange', leave);
      dialog.remove();
      if (button.isConnected) button.focus({ preventScroll: true });
    };
    dialog.showModal();
    dialog.querySelector('[data-slug]')?.focus();
  }

  function bind(button, dropArea) {
    button.setAttribute('aria-haspopup', 'dialog');
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.hidden = true;
    dropArea.append(input);
    button.addEventListener('click', () => input.click());
    input.onchange = () => {
      suggestDialog([...input.files], button);
      input.value = '';
    };
    dropArea.addEventListener('dragover', e => {
      if (!e.dataTransfer.types.includes('Files')) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      dropArea.classList.add('kg-dropping');
    });
    dropArea.addEventListener('dragleave', e => {
      if (!dropArea.contains(e.relatedTarget)) dropArea.classList.remove('kg-dropping');
    });
    dropArea.addEventListener('drop', e => {
      dropArea.classList.remove('kg-dropping');
      if (!e.dataTransfer.types.includes('Files')) return;
      e.preventDefault();
      suggestDialog([...e.dataTransfer.files], button);
    });
  }

  window.KitPicker = { bind };
})();
