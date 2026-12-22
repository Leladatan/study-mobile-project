# Среда разработки

## Инструменты

| Инструмент | Версия |
| --- | --- |
| Node.js | 24.18.0 |
| npm | 11.16.0 |
| Git | 2.55.0 |
| Expo CLI | 57.0.26 |
| ОС | Windows 11 Pro |

## Зависимости

| Пакет | Версия | Зачем |
| --- | --- | --- |
| `expo` | 58.0.26 | Expo SDK |
| `react-native` | 0.88.1 | |
| `react` | 19.3.0 | |
| `expo-status-bar` | 58.0.5 | статус-бар |
| `react-dom` | 19.3.0 | запуск в браузере |
| `react-native-web` | 0.21.4 | запуск в браузере |
| `@expo/metro-runtime` | 58.0.17 | запуск в браузере |
| `expo-router` | 58.0.32 | навигация по структуре папок |
| `react-native-safe-area-context` | 5.11.1 | безопасные отступы |
| `react-native-screens` | 4.30.1 | нативные экраны |
| `expo-linking` | 58.0.17 | прямые ссылки |
| `expo-constants` | 58.0.16 | конфигурация приложения |
| `expo-font` | 58.0.12 | загрузка PT Sans |
| `expo-splash-screen` | 58.0.15 | splash screen |
| `expo-audio` | 58.0.12 | короткий звук |
| `expo-asset` | 58.0.21 | peer-зависимость expo-audio и статические ресурсы |
| `expo-system-ui` | 58.0.7 | системный фон и userInterfaceStyle на Android |
| `react-native-reanimated` | 4.7.1 | анимации и layout списка |
| `react-native-gesture-handler` | 3.3.0 | свайп в избранном |
| `react-native-worklets` | 0.13.3 | worklets для Reanimated 4 |
| `expo-image-picker` | ~58.0.10 | камера и выбор фото |
| `expo-location` | ~58.0.24 | геометка |
| `expo-notifications` | ~58.1.11 | локальные напоминания |
| `expo-file-system` | ~58.0.17 | копия фото в документах |
| `@react-native-async-storage/async-storage` | 2.2.0 | метаданные карточки |
| `typescript` | 6.0.3 | проверка типов |
| `@types/react` | ~19.3.0 | типы React |
| `eslint` | ^9.0.0 | линтер |
| `eslint-config-expo` | ~58.0.4 | правила ESLint для Expo |
| `tsx` | 4.23.15 | запуск тестов на TypeScript |
| `@types/node` | 26.6.5 | типы для тестов |

Сеть на `fetch` внутри `transportService`. Глобальное состояние — Redux Toolkit и RTK Query;
локальный UI каталога по-прежнему на хуках. Платформенные данные карточки (фото, геометка,
напоминание) лежат в AsyncStorage и не проходят через сетевой слой.

Камера, геолокация и локальные уведомления требуют нативных модулей. В Expo Go на iPhone они
работают, но схема `worlddex://` и итоговые `Info.plist` / `AndroidManifest.xml` проверяются
только в development build. Ресурсы Sprint 7 (иконка, adaptive icon, splash, шрифт, звук)
и свайп/жесты также требуют preview или release сборки; профиль `preview` описан в `eas.json`.

Звуковой контроллер на web отключён: статический экспорт не вызывает аудио-хук на сервере.

Проект создан командой:

```bash
npx create-expo-app@latest worlddex --template blank-typescript
```

## Запуск

| Где | Команда | Что нужно |
| --- | --- | --- |
| Телефон | `npm start` | приложение Expo Go, телефон и компьютер в одной сети |
| Android-эмулятор | `npm run android` | Android Studio |
| Браузер | `npm run web` | ничего |

## Проверки

| Проверка | Команда | Результат |
| --- | --- | --- |
| Типы | `npm run typecheck` | без ошибок |
| Линтер | `npm run lint` | 0 ошибок, 0 предупреждений |
| Тесты | `npm test` | 74 теста проходят |
| Конфигурация Expo | `npx expo-doctor` | проверяется командой |

Тесты запускаются через `tsx`, потому что исходники импортируются без расширения `.ts`,
как того требует сборщик Metro, а Node такие импорты сам не разрешает.

ESLint проверяет и правила hooks (`react-hooks/rules-of-hooks`): если вызвать `useState`
внутри `if`, будет ошибка.

## Metro и Hermes

- **Metro** собирает код проекта в один бандл и отдаёт его на телефон или в браузер. Когда файл
  меняется, Metro пересобирает только его — на этом работает Fast Refresh.
- **Hermes** — движок JavaScript, который выполняет бандл на телефоне. В `app.json` движок
  не указан, поэтому используется Hermes по умолчанию. Это видно в адресе бандла:
  `transform.engine=hermes`.

Коротко: Metro собирает код на компьютере, Hermes выполняет его на устройстве. Ошибки сборки
приходят от Metro, ошибки во время работы — из Hermes.

Fast Refresh проверен: после изменения `title` в `src/data/topics.ts` экран обновился
без перезапуска.

## Известные проблемы

**Телефон не подключается при включённом VPN.** Expo может подставить в QR-код адрес VPN,
до которого телефон не достучится. Нужно выключить VPN или указать локальный IP компьютера:

```powershell
$env:EXPO_PACKAGER_HOSTNAME = "192.168.x.x"; npm start
```

**Metro падает с `EINVAL: readlink`.** Проект лежит в OneDrive, и после `npm install` Metro
не может прочитать часть файлов из старого кэша. Помогает запуск с очисткой кэша:

```bash
npx expo start --clear
```

**Git не удаляет папку при смене ветки.** Папку держит OneDrive. Нужно поставить синхронизацию
на паузу. Надёжнее всего перенести проект из OneDrive, например в `C:\dev\worlddex`.
