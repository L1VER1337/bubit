const WebSocket = require('ws');

// Тикер для отслеживания (можно изменить)
const TICKER = 'WHITEWHALEUSDT';

// Количество знаков в микросекундах (по умолчанию 6, можно изменить на 3 и т.д.)
const MICROSECONDS_DIGITS = 6;

// Подключение к публичному WebSocket Bybit для фьючерсов
const ws = new WebSocket('wss://stream.bybit.com/v5/public/linear');

ws.on('open', () => {
  console.log('Подключено к Bybit WebSocket');
  
  // Подписка на канал сделок (trades)
  const subscribeMsg = {
    op: 'subscribe',
    args: [`publicTrade.${TICKER}`]
  };
  
  ws.send(JSON.stringify(subscribeMsg));
  console.log(`Подписка на сделки для ${TICKER}\n`);
});

ws.on('message', (data) => {
  try {
    const message = JSON.parse(data.toString());
    
    // Обработка данных о сделках
    if (message.topic && message.topic.startsWith('publicTrade.')) {
      const trades = message.data || [];
      
      trades.forEach(trade => {
        const timestamp = parseInt(trade.T);
        const date = new Date(timestamp);
        
        // Форматируем время: часы:минуты:секунды
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        const seconds = date.getSeconds().toString().padStart(2, '0');
        const time = `${hours}:${minutes}:${seconds}`;
        
        // Извлекаем микросекунды (последние 6 цифр из timestamp)
        const microseconds = (timestamp % 1000000).toString().padStart(6, '0');
        // Обрезаем до нужного количества знаков
        const microsecondsStr = microseconds.slice(0, MICROSECONDS_DIGITS).padStart(MICROSECONDS_DIGITS, '0');
        
        // Объем в лотах
        const volume = parseFloat(trade.v);
        const volumeStr = volume.toString();
        
        const side = trade.S; // 'Buy' или 'Sell'
        
        // Цвета: зеленый для покупок, красный для продаж
        const color = side === 'Buy' ? '\x1b[32m' : '\x1b[31m'; // 32 = зеленый, 31 = красный
        const reset = '\x1b[0m';
        
        // Вывод: время, мкс, объем (3 столбца)
        console.log(`${color}${time} ${microsecondsStr} ${volumeStr}${reset}`);
      });
    }
  } catch (error) {
    console.error('Ошибка обработки сообщения:', error);
  }
});

ws.on('error', (error) => {
  console.error('Ошибка WebSocket:', error);
});

ws.on('close', () => {
  console.log('\nСоединение закрыто');
});

// Обработка завершения процесса
process.on('SIGINT', () => {
  console.log('\nЗавершение работы...');
  ws.close();
  process.exit(0);
});
