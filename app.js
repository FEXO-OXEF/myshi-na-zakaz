(() => {
  const form = document.querySelector('#order-form');
  const status = document.querySelector('#form-status');
  const productSelect = form.elements.product;
  document.querySelectorAll('.product-card').forEach((card) => {
    const select = () => {
      const name = card.dataset.product;
      const option = [...productSelect.options].find((item) => item.textContent === name);
      if (option) productSelect.value = option.value;
      document.querySelector('#order').scrollIntoView({ behavior: 'smooth' });
    };
    card.addEventListener('click', select);
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(); }
    });
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    status.textContent = '';
    status.classList.remove('error');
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
        ? 'Сервис заявок пока не подключён. Напишите владельцу сайта.' : error.message;
      status.classList.add('error');
    } finally {
      submit.disabled = false;
      submit.querySelector('span').textContent = '↗';
    }
  });
})();

