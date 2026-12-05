(() => {
  const form = document.querySelector('#order-form');
  const status = document.querySelector('#form-status');
  const productSelect = form.elements.product;
  const nameInput = form.elements.name;
  const phoneInput = form.elements.phone;
  const telegramInput = form.elements.telegram;
  const badNameRoots = [
    'хуй', 'хуя', 'хуе', 'хуи', 'пизд', 'бляд', 'бля', 'еб', 'ёб',
    'сука', 'мудак', 'мудила', 'гандон', 'шлюх', 'пидор', 'пидар',
    'долбоеб', 'долбоёб', 'залуп', 'fuck', 'shit', 'bitch', 'asshole', 'cunt'
  ];
  const isProfane = (value) => {
    const words = value.normalize('NFKC').toLowerCase().replace(/ё/g, 'е').match(/[a-zа-я0-9]+/g) || [];
    return words.some((word) => badNameRoots.some((root) => word.startsWith(root.replace(/ё/g, 'е'))));
  };
  const phoneDigits = (value) => {
    let digits = value.replace(/\D/g, '');
    if (digits.startsWith('7') || digits.startsWith('8')) digits = digits.slice(1);
    return digits.slice(0, 10);
  };
  const formatPhone = (digits) => {
    if (!digits) return '+7 ';
    let value = `+7 (${digits.slice(0, 3)}`;
    if (digits.length >= 3) value += ')';
    if (digits.length > 3) value += ` ${digits.slice(3, 6)}`;
    if (digits.length > 6) value += `-${digits.slice(6, 8)}`;
    if (digits.length > 8) value += `-${digits.slice(8, 10)}`;
    return value;
  };

  document.querySelectorAll('.product-card').forEach((card) => {
    const select = () => {
      productSelect.value = card.dataset.product;
      document.querySelector('#order').scrollIntoView({ behavior: 'smooth' });
    };
    card.addEventListener('click', select);
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(); }
    });
  });

  phoneInput.addEventListener('focus', () => {
    if (!phoneInput.value) phoneInput.value = '+7 ';
    phoneInput.setSelectionRange(phoneInput.value.length, phoneInput.value.length);
  });
  phoneInput.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || ['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter'].includes(event.key)) return;
    if (!/^\d$/.test(event.key)) event.preventDefault();
  });
  phoneInput.addEventListener('input', () => {
    phoneInput.value = formatPhone(phoneDigits(phoneInput.value));
    phoneInput.setSelectionRange(phoneInput.value.length, phoneInput.value.length);
    phoneInput.setCustomValidity('');
  });
  phoneInput.addEventListener('blur', () => {
    if (!phoneDigits(phoneInput.value)) phoneInput.value = '';
  });

  telegramInput.addEventListener('focus', () => {
    if (!telegramInput.value) telegramInput.value = '@';
    telegramInput.setSelectionRange(telegramInput.value.length, telegramInput.value.length);
  });
  telegramInput.addEventListener('input', () => {
    const username = telegramInput.value.replace(/^@+/, '').replace(/[^A-Za-z0-9_]/g, '').slice(0, 32);
    telegramInput.value = `@${username}`;
    telegramInput.setSelectionRange(telegramInput.value.length, telegramInput.value.length);
  });
  telegramInput.addEventListener('blur', () => {
    if (telegramInput.value === '@') telegramInput.value = '';
  });
  nameInput.addEventListener('input', () => nameInput.setCustomValidity(''));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    status.textContent = '';
    status.classList.remove('error');
    if (isProfane(nameInput.value)) {
      nameInput.setCustomValidity('Укажи имя без ненормативной лексики.');
      nameInput.reportValidity();
      status.textContent = 'Проверь имя: ненормативная лексика не допускается.';
      status.classList.add('error');
      return;
    }
    if (!/^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/.test(phoneInput.value)) {
      phoneInput.setCustomValidity('Введи полный российский номер в формате +7 (999) 123-45-67.');
      phoneInput.reportValidity();
      return;
    }

    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    submit.querySelector('span').textContent = '…';
    const data = Object.fromEntries(new FormData(form).entries());
    try {
      const response = await fetch(window.ORDER_API_URL || 'https://wxxvdaozpxjppkrpupaa.supabase.co/functions/v1/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Не удалось отправить заявку. Попробуйте ещё раз.');
      form.reset();
      status.textContent = 'Заявка отправлена! Скоро свяжемся с тобой.';
    } catch (error) {
      status.textContent = error.message.includes('Failed to fetch')
        ? 'Не удалось связаться с сервисом. Попробуйте позже.' : error.message;
      status.classList.add('error');
    } finally {
      submit.disabled = false;
      submit.querySelector('span').textContent = '↗';
    }
  });
})();

