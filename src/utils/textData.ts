/**
 * SPDX-License-Identifier: Apache-2.0
 */

export const MONKEY_WORDS = [
  "the", "be", "to", "of", "and", "a", "in", "that", "have", "i", "it", "for", "not", "on", "with", "he", "as", "you", 
  "do", "at", "this", "but", "his", "by", "from", "they", "we", "say", "her", "she", "or", "an", "will", "my", "one", 
  "all", "would", "there", "their", "what", "so", "up", "out", "if", "about", "who", "get", "which", "go", "me", "when", 
  "make", "can", "like", "time", "no", "just", "him", "know", "take", "people", "into", "year", "your", "good", "some", 
  "could", "them", "see", "other", "than", "then", "now", "look", "only", "come", "its", "over", "think", "also", 
  "back", "after", "use", "two", "how", "our", "work", "first", "well", "way", "even", "new", "want", "because", "any", 
  "these", "give", "day", "most", "us", "fast", "type", "keyboard", "monkey", "racer", "speed", "power", "accuracy",
  "mistake", "character", "reverie", "uzbekistan", "tashkent", "samarkand", "bukhara", "silkroad", "registan"
];

export const TYPING_PARAGRAPHS = [
  {
    title: "The Silk Road Splendor",
    text: "For centuries, the ancient Silk Road coursed throughout the heart of Central Asia, carving a path of commerce, culture, and intellectual renaissance. Cities like Samarkand and Bukhara became glowing beacons of astronomy, mathematics, and philosophy, drawing travelers and pioneers worldwide to experience their striking lapis lazuli domes."
  },
  {
    title: "The Digital Frontier",
    text: "Modern engineering requires deep resilience and continuous learning. As codebases grow and artificial intelligence models advance, developers must master typing precision, keyboard shortcuts, and logical systems in order to architect safe, scalable applications capable of supporting millions of concurrent global interactions."
  },
  {
    title: "The Spirit of the Keyboard",
    text: "A keyboard is not merely an input output peripheral; it serves as a direct extension of a modern human's thoughts. The responsive tactile bump of a mechanical switch combined with a rhythmic, high speed flow of letters forms an exquisite sensory feedback loop that makes drafting scripts feel like playing a classical grand piano."
  },
  {
    title: "Samarkand Majestic Registon",
    text: "Registan Square stands proudly in the historical center of Samarkand, flanked on all three sides by majestic madrasahs covered in intricate blue mosaics. It represents the height of medieval Islamic architecture and remains a spectacular monument reminding humanity of Timur's golden age of discovery."
  },
  {
    title: "The Psychology of Friction",
    text: "High typing speed requires a quiet mind. If you strive too hard and tense your fingers with expectation, your accuracy will inevitably drop. True keyboard masters understand that effortless speed is a byproduct of relaxation; they let their muscle memory guide their hands toward perfect rhythmic execution without doubt."
  }
];

export function getRandomWords(count: number): string {
  const shuffled = [...MONKEY_WORDS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).join(" ");
}

export function getRandomParagraph() {
  const randomIndex = Math.floor(Math.random() * TYPING_PARAGRAPHS.length);
  return TYPING_PARAGRAPHS[randomIndex];
}
