const text = (pl, en, it) => ({ pl, en, it });
const choice = (picture, label, correct = false) => ({ picture, label, correct });

export const dailyScenes = [
  { id: 'morning', area: 'day', picture: '🌅🛏️', question: text('Jest rano. Co możemy zrobić po przebudzeniu?', 'It is morning. What can we do after waking up?', 'È mattina. Cosa possiamo fare dopo il risveglio?'), options: [
    choice('👕', text('Ubrać się', 'Get dressed', 'Vestirsi'), true), choice('🌙🛏️', text('Położyć się na noc', 'Go to bed for the night', 'Andare a dormire per la notte')) ] },
  { id: 'evening', area: 'day', picture: '🌙🛏️', question: text('Jest wieczór. Co możemy zrobić przed snem?', 'It is evening. What can we do before bed?', 'È sera. Cosa possiamo fare prima di dormire?'), options: [
    choice('📖', text('Posłuchać bajki', 'Listen to a bedtime story', 'Ascoltare una favola'), true), choice('🍳🌅', text('Zjeść śniadanie', 'Eat breakfast', 'Fare colazione')) ] },
  { id: 'winter', area: 'season', picture: '❄️☃️', question: text('Jest zima i pada śnieg. Co możemy ulepić?', 'It is winter and snowing. What can we make?', 'È inverno e nevica. Cosa possiamo costruire?'), options: [
    choice('☃️', text('Bałwana', 'A snowman', 'Un pupazzo di neve'), true), choice('🏖️🏰', text('Zamek z piasku', 'A sandcastle', 'Un castello di sabbia')) ] },
  { id: 'summer', area: 'season', picture: '☀️🏖️', question: text('Latem jest ciepło. Co możemy robić na plaży?', 'Summer is warm. What can we do at the beach?', 'In estate fa caldo. Cosa possiamo fare in spiaggia?'), options: [
    choice('🏖️🏰', text('Budować zamek z piasku', 'Build a sandcastle', 'Costruire un castello di sabbia'), true), choice('☃️', text('Lepić bałwana ze śniegu', 'Make a snowman', 'Fare un pupazzo di neve')) ] },
  { id: 'hands', area: 'hygiene', picture: '👐🍽️', question: text('Przed jedzeniem umyjemy ręce. Czego potrzebujemy?', 'We wash our hands before eating. What do we need?', 'Laviamo le mani prima di mangiare. Cosa ci serve?'), options: [
    choice('🚰🧼', text('Wody i mydła', 'Water and soap', 'Acqua e sapone'), true), choice('🧸', text('Misia', 'A teddy bear', 'Un orsacchiotto')) ] },
  { id: 'teeth', area: 'hygiene', picture: '😁🦷', question: text('Czym myjemy zęby?', 'What do we use to brush our teeth?', 'Con cosa laviamo i denti?'), options: [
    choice('🪥', text('Szczoteczką i pastą', 'A toothbrush and toothpaste', 'Spazzolino e dentifricio'), true), choice('🧦', text('Skarpetką', 'A sock', 'Un calzino')) ] },
  { id: 'rain', area: 'clothes', picture: '🌧️🚶', question: text('Pada deszcz. Co możemy założyć?', 'It is raining. What can we wear?', 'Piove. Cosa possiamo indossare?'), options: [
    choice('🧥', text('Kurtkę przeciwdeszczową', 'A raincoat', 'Un impermeabile'), true), choice('🩱', text('Strój kąpielowy', 'A swimsuit', 'Un costume da bagno')) ] },
  { id: 'crossing', area: 'safety', picture: '🚶🚦🛣️', question: text('Chcemy przejść przez ulicę. Co robimy?', 'We want to cross the road. What do we do?', 'Vogliamo attraversare la strada. Cosa facciamo?'), options: [
    choice('🛑🧑‍🧒', text('Zatrzymujemy się i prosimy dorosłego o pomoc', 'Stop and ask an adult for help', 'Ci fermiamo e chiediamo aiuto a un adulto'), true), choice('🏃🛣️', text('Biegniemy sami na ulicę', 'Run into the road alone', 'Corriamo da soli in strada')) ] },
  { id: 'lost', area: 'safety', picture: '🧒❓', question: text('Nie widzisz opiekuna. Co możesz zrobić?', 'You cannot see your caregiver. What can you do?', 'Non vedi chi si prende cura di te. Cosa puoi fare?'), options: [
    choice('👮🗣️', text('Poprosić zaufanego dorosłego o pomoc', 'Ask a trusted adult for help', 'Chiedere aiuto a un adulto fidato'), true), choice('🏃', text('Odejść samemu daleko', 'Go far away alone', 'Andare lontano da soli')) ] },
  { id: 'sad', area: 'emotions', picture: '🧒😢🧸', question: text('Dziecku jest smutno. Jak możemy je wesprzeć? Porozmawiaj o tym z opiekunem.', 'A child feels sad. How could we help? Talk about it with your caregiver.', 'Un bambino è triste. Come possiamo aiutarlo? Parlane con chi si prende cura di te.'), options: [
    choice('🗣️👂', text('Zapytać i wysłuchać', 'Ask and listen', 'Chiedere e ascoltare'), true), choice('🧑‍🧒', text('Poprosić dorosłego o pomoc', 'Ask an adult for help', 'Chiedere aiuto a un adulto'), true), choice('😂👉', text('Śmiać się z dziecka', 'Laugh at the child', 'Ridere del bambino')) ] },
  { id: 'feelings', area: 'emotions', picture: '🧒🎁', question: text('Dziecko dostało prezent. Co może czuć? Porozmawiaj z opiekunem.', 'A child got a gift. How might they feel? Talk with your caregiver.', 'Un bambino ha ricevuto un regalo. Come potrebbe sentirsi? Parlane con chi si prende cura di te.'), options: [
    choice('😊', text('Radość', 'Happy', 'Felicità'), true), choice('😮', text('Zaskoczenie', 'Surprised', 'Sorpresa'), true), choice('😴', text('Zawsze senność', 'Always sleepy', 'Sempre assonnato')) ] },
];

export const weekScenes = [
  { id: 'monday', area: 'week', picture: '📅1️⃣', question: text('To poniedziałek. Posłuchaj nazw i wybierz poniedziałek.', 'This is Monday. Listen and choose Monday.', 'Questo è lunedì. Ascolta e scegli lunedì.'), options: [
    choice('📅1️⃣', text('Poniedziałek', 'Monday', 'Lunedì'), true), choice('📅2️⃣', text('Wtorek', 'Tuesday', 'Martedì')) ] },
  { id: 'sunday', area: 'week', picture: '📅🌻', question: text('To niedziela. Posłuchaj nazw i wybierz niedzielę.', 'This is Sunday. Listen and choose Sunday.', 'Questa è domenica. Ascolta e scegli domenica.'), options: [
    choice('📅🌻', text('Niedziela', 'Sunday', 'Domenica'), true), choice('📅⭐', text('Sobota', 'Saturday', 'Sabato')) ] },
];

export const isCorrect = (scene, index) => Boolean(scene.options[index]?.correct);
