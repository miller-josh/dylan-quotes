#!/usr/bin/env node

import axios from 'axios';
import chalk from 'chalk';
import { Command } from 'commander';
import figlet from 'figlet';
import ora from 'ora';

// Define types
interface Quote {
  text: string;
  songTitle: string;
  score: number;
  compositeScore?: number; // Optional composite score for advanced ranking
}

interface Options {
  numQuotes: number;
  theme?: string;
  debug?: boolean;
}

// Constants
const API_BASE_URL = 'https://api.lyrics.ovh/v1/Bob%20Dylan';
const MAX_WORDS = 35;
const DEFAULT_NUM_QUOTES = 1;
const MIN_QUOTE_SCORE = 1.5; // Minimum score for a quote to be considered "wise"
const SONG_BATCH_SIZE = 15; // Process this many songs at once to avoid rate limiting
const MINIMUM_SONGS_TO_PROCESS = 100; // Minimum number of songs to process

// Initialize the command line program
const program = new Command();
program
  .name('dylan-quotes')
  .description('CLI tool that generates random, meaningful quotes from Bob Dylan songs')
  .version('1.0.0')
  .option('-n, --number <number>', 'Number of quotes to generate', String(DEFAULT_NUM_QUOTES))
  .option('-t, --theme <theme>', 'Display theme (classic, vibrant, minimal)', 'classic')
  .option('-d, --debug', 'Debug mode: display raw quote text without formatting')
  .parse(process.argv);

const options = program.opts();

/**
 * Returns a list of Bob Dylan song titles.
 * This is an extensive selection of songs from across his career.
 */
function getDylanSongs(): string[] {
  return [
    // Essential classics
    "Blowin' in the Wind",
    "The Times They Are a-Changin'",
    "Like a Rolling Stone",
    "Mr. Tambourine Man",
    "Knockin' on Heaven's Door",
    "Tangled Up in Blue",
    "Just Like a Woman",
    "All Along the Watchtower",
    "Shelter from the Storm",
    "Forever Young",
    "Desolation Row",
    "Hurricane",
    "Lay Lady Lay",
    "Stuck Inside of Mobile with the Memphis Blues Again",
    "Subterranean Homesick Blues",
    "Don't Think Twice, It's All Right",
    "Positively 4th Street",
    "A Hard Rain's a-Gonna Fall",
    "It Ain't Me Babe",
    "Visions of Johanna",
    "Every Grain of Sand",
    "It's Alright, Ma (I'm Only Bleeding)",
    "Gotta Serve Somebody",
    "I Want You",
    "Simple Twist of Fate",
    "Not Dark Yet",
    "Things Have Changed",
    "Masters of War",
    "Love Minus Zero/No Limit",
    "Jokerman",
    "Chimes of Freedom",
    "Idiot Wind",
    "I Shall Be Released",
    "My Back Pages",
    "To Ramona",
    "One More Cup of Coffee",
    "Make You Feel My Love",
    "Man in the Long Black Coat",
    "When the Deal Goes Down",
    "Blind Willie McTell",
    // 60s classics
    "Ballad of a Thin Man",
    "Maggie's Farm",
    "Sad-Eyed Lady of the Lowlands",
    "Just Like Tom Thumb's Blues",
    "Highway 61 Revisited",
    "Queen Jane Approximately",
    "One Too Many Mornings",
    "With God on Our Side",
    "Gates of Eden",
    "It Takes a Lot to Laugh, It Takes a Train to Cry",
    "Tombstone Blues",
    "Ballad in Plain D",
    "She Belongs to Me",
    "Restless Farewell",
    "Boots of Spanish Leather",
    "The Lonesome Death of Hattie Carroll",
    "When the Ship Comes In",
    "Only a Pawn in Their Game",
    "North Country Blues",
    "Bob Dylan's Dream",
    "Talkin' World War III Blues",
    "Talkin' New York",
    "Song to Woody",
    "Spanish Harlem Incident",
    "Chimes of Freedom",
    "My Back Pages",
    "The Ballad of Hollis Brown",
    "Percy's Song",
    "Mixed-Up Confusion",
    "Tomorrow Is a Long Time",
    // 70s classics
    "Isis",
    "Hurricane",
    "Mozambique",
    "Oh, Sister",
    "Sara",
    "Black Diamond Bay",
    "One More Cup of Coffee",
    "Joey",
    "Romance in Durango",
    "If You See Her, Say Hello",
    "You're a Big Girl Now",
    "Idiot Wind",
    "You're Gonna Make Me Lonesome When You Go",
    "Meet Me in the Morning",
    "Lily, Rosemary and the Jack of Hearts",
    "Buckets of Rain",
    "Dirge",
    "Never Say Goodbye",
    "Wedding Song",
    "Forever Young",
    "Something There Is About You",
    "Hazel",
    "New Pony",
    "Señor (Tales of Yankee Power)",
    "No Time to Think",
    "Where Are You Tonight? (Journey Through Dark Heat)",
    "Changing of the Guards",
    "New Morning",
    "Day of the Locusts",
    "If Not for You",
    // 80s-90s selections
    "Every Grain of Sand",
    "Jokerman",
    "I and I",
    "License to Kill",
    "Sweetheart Like You",
    "Tight Connection to My Heart",
    "When the Night Comes Falling from the Sky",
    "Dark Eyes",
    "Brownsville Girl",
    "Silvio",
    "Man in the Long Black Coat",
    "Most of the Time",
    "What Good Am I?",
    "Ring Them Bells",
    "Shooting Star",
    "Under the Red Sky",
    "God Knows",
    "Series of Dreams",
    "Disease of Conceit",
    "Political World",
    "Everything Is Broken",
    "What Was It You Wanted",
    "Born in Time",
    "TV Talkin' Song",
    "2 X 2",
    "Dignity",
    "Blood in My Eyes",
    "World Gone Wrong",
    "Blind Willie McTell",
    "Foot of Pride",
    // 2000s onward
    "Things Have Changed",
    "Mississippi",
    "High Water (For Charley Patton)",
    "Lonesome Day Blues",
    "Honest With Me",
    "Sugar Baby",
    "Thunder on the Mountain",
    "Spirit on the Water",
    "Workingman's Blues #2",
    "Beyond the Horizon",
    "Nettie Moore",
    "The Levee's Gonna Break",
    "Ain't Talkin'",
    "Duquesne Whistle",
    "Soon After Midnight",
    "Long and Wasted Years",
    "Pay in Blood",
    "Scarlet Town",
    "Early Roman Kings",
    "Tempest",
    "Narrow Way",
    "Roll on John",
    "I Contain Multitudes",
    "False Prophet",
    "My Own Version of You",
    "I've Made Up My Mind to Give Myself to You",
    "Black Rider",
    "Goodbye Jimmy Reed",
    "Mother of Muses",
    "Crossing the Rubicon",
    "Key West (Philosopher Pirate)",
    "Murder Most Foul"
  ];
}

/**
 * Fetches lyrics for a given Bob Dylan song using the lyrics.ovh API
 * @param songTitle - The title of the Bob Dylan song
 * @returns The lyrics of the song or null if there was an error
 */
async function getSongLyrics(songTitle: string): Promise<string | null> {
  try {
    const url = `${API_BASE_URL}/${encodeURIComponent(songTitle)}`;
    const response = await axios.get(url, { timeout: 10000 });
    
    if (response.status === 200) {
      return response.data.lyrics;
    } else {
      console.error(chalk.yellow(`Error fetching lyrics for '${songTitle}': ${response.status}`));
      return null;
    }
  } catch (error) {
    // Don't display error for each song attempt to keep the output clean
    return null;
  }
}

/**
 * Clean raw lyrics text
 * @param lyrics - Raw lyrics text to clean
 * @returns Cleaned lyrics text
 */
function cleanLyrics(lyrics: string): string {
  return lyrics
    // Remove square brackets content like [Verse] or [Chorus]
    .replace(/\[.*?\]/g, '')
    // Normalize line breaks
    .replace(/\r\n/g, '\n')
    // Remove excess whitespace
    .replace(/\s+/g, ' ')
    // Fix common OCR errors in lyrics
    .replace(/'/g, "'")
    .trim();
}

/**
 * Split text into sentences
 * @param text - The text to split into sentences
 * @returns Array of sentences
 */
function splitIntoSentences(text: string): string[] {
  // Better sentence splitter using regular expressions
  // Split on periods, question marks, or exclamation marks followed by space or newline
  return text.split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(s => s.length > 0);
}

/**
 * Calculate a wisdom score for a potential quote
 * @param text - The potential quote text
 * @returns A numerical score representing the perceived wisdom
 */
function calculateWisdomScore(text: string): number {
  // Define "wisdom" indicators
  const philosophicalConcepts = ["truth", "life", "dream", "time", "freedom", "soul", "fate", "path", "journey", "wisdom", "destiny", "reality"];
  const emotionalInsightWords = ["love", "heart", "mind", "fear", "hope", "pain", "joy", "wonder", "believe", "feel", "know", "understand"];
  const metaphoricalConcepts = ["road", "wind", "river", "mountain", "sea", "sky", "star", "shadow", "light", "darkness", "fire", "door"];
  const juxtapositionWords = ["but", "yet", "although", "despite", "however", "still", "though", "nevertheless", "regardless", "even so"];
  
  const lowercaseText = text.toLowerCase();
  let score = 0;
  
  // Analyze for philosophical concepts (highest weight)
  for (const concept of philosophicalConcepts) {
    if (lowercaseText.includes(concept)) {
      score += 1.5;
    }
  }
  
  // Analyze for emotional/perceptual words (medium weight)
  for (const word of emotionalInsightWords) {
    if (lowercaseText.includes(word)) {
      score += 1.0;
    }
  }
  
  // Analyze for metaphorical concepts (high weight)
  for (const concept of metaphoricalConcepts) {
    if (lowercaseText.includes(concept)) {
      score += 1.2;
    }
  }
  
  // Analyze for juxtaposition (high weight, often indicates wisdom)
  for (const word of juxtapositionWords) {
    if (lowercaseText.includes(` ${word} `)) {
      score += 1.2;
    }
  }
  
  // Check for rhyming phrases (high weight)
  const rhymeScore = detectRhyme(text);
  score += rhymeScore * 2.0;
  
  // Bonus for questions (often philosophical)
  if (text.includes("?")) {
    score += 1.0;
  }
  
  // Word count bonus (ideal length is 8-25 words)
  const wordCount = text.split(/\s+/).length;
  if (wordCount >= 8 && wordCount <= 25) {
    score += 1.0;
  } else if (wordCount < 4) {
    // Penalty for very short quotes
    score -= 1.0;
  }
  
  // Bonus for universal truths (sentences with "all," "every," "never," "always")
  const universalWords = ["all", "every", "never", "always", "none", "nothing", "everything"];
  for (const word of universalWords) {
    if (lowercaseText.includes(` ${word} `)) {
      score += 0.8;
    }
  }
  
  return score;
}

/**
 * Detect rhyming patterns in a text
 * @param text - The text to analyze for rhymes
 * @returns A score representing the strength of rhyming (0 to 1)
 */
function detectRhyme(text: string): number {
  // Split the text into words
  const words = text.toLowerCase().split(/\s+/);
  if (words.length < 4) return 0; // Need at least 4 words for rhyming
  
  let rhymeScore = 0;
  
  // Check for end rhymes between nearby lines
  // Extract last words of phrases split by common delimiters
  const phrases = text.split(/[,.;\n]/);
  const lastWords = phrases.map(phrase => {
    const trimmedPhrase = phrase.trim();
    const phraseWords = trimmedPhrase.split(/\s+/);
    return phraseWords[phraseWords.length - 1]?.toLowerCase() || '';
  }).filter(word => word.length > 2); // Only consider words with 3+ chars
  
  // Compare last words for potential rhymes
  for (let i = 0; i < lastWords.length - 1; i++) {
    for (let j = i + 1; j < lastWords.length; j++) {
      const word1 = lastWords[i];
      const word2 = lastWords[j];
      
      if (word1 && word2) {
        // Consider it a rhyme if the last 2 or more characters match
        // but the words aren't identical
        if (word1 !== word2 && 
            word1.length > 3 && 
            word2.length > 3 && 
            word1.slice(-2) === word2.slice(-2)) {
          rhymeScore += 0.5;
        }
      }
    }
  }
  
  // Check for internal rhyme (same line rhymes)
  for (let i = 0; i < words.length - 2; i++) {
    const word1 = words[i];
    // Check words that are close but not adjacent
    for (let j = i + 2; j < Math.min(i + 6, words.length); j++) {
      const word2 = words[j];
      if (word1.length > 3 && 
          word2.length > 3 && 
          word1 !== word2 && 
          word1.slice(-2) === word2.slice(-2)) {
        rhymeScore += 0.25;
      }
    }
  }
  
  // Cap the score at 1
  return Math.min(rhymeScore, 1);
}

/**
 * Extract quotes from lyrics
 * @param lyrics - The full lyrics text
 * @returns An array of potential quotes
 */
function extractQuotes(lyrics: string): Array<{text: string; score: number}> {
  const sentences = lyrics.split(/(?<=[.?!;:])\s+/);
  const potentialQuotes: Array<{text: string; score: number}> = [];
  
  for (let i = 0; i < sentences.length; i++) {
    let quote = sentences[i].trim();
    if (!quote) continue;
    
    // Sometimes lyrics have line markers like "Verse:" or "Chorus:" - skip these
    if (quote.match(/^(Verse|Chorus|Bridge|Outro|Intro|Hook):/i)) {
      continue;
    }
    
    // Skip very short sentences or common interjections
    if (quote.length < 10 || quote.match(/^(Oh|Ah|Hey|Yeah|Mmm|La|Na|Ooh)\b/i)) {
      continue;
    }
    
    // Check if it's the beginning of a longer thought that continues
    if (i < sentences.length - 1 && quote.split(/\s+/).length < 8) {
      const nextSentence = sentences[i + 1].trim();
      if (nextSentence && !nextSentence.match(/^(Verse|Chorus|Bridge|Outro|Intro|Hook):/i)) {
        quote = `${quote} ${nextSentence}`;
        i++; // Skip the next sentence since we included it
      }
    }
    
    // Check word count - looking for insightful quotes with up to 25 words
    const wordCount = quote.split(/\s+/).length;
    if (wordCount <= 25) {
      // Calculate wisdom score
      const score = calculateWisdomScore(quote);
      
      // Only add quotes with a decent wisdom score
      if (score >= MIN_QUOTE_SCORE) {
        potentialQuotes.push({ text: quote, score });
      }
    }
  }
  
  return potentialQuotes;
}

/**
 * Get quotes from a specific song
 * @param songTitle - The title of the song to search
 * @returns Promise resolving to an array of quotes from the song
 */
async function getQuotesFromSong(songTitle: string): Promise<Quote[]> {
  // Get the lyrics and extract quotes
  const lyrics = await getSongLyrics(songTitle);
  if (!lyrics) {
    return [];
  }

  const cleanedLyrics = cleanLyrics(lyrics);
  
  // Extract potential quotes
  const quotes = extractQuotes(cleanedLyrics);
  
  // Add the song title to each quote
  return quotes.map(quote => ({
    text: quote.text,
    score: quote.score,
    songTitle
  }));
}

/**
 * Advanced language model inspired quote selection engine
 * Processes a large number of songs and selects quotes using a multi-stage filtering approach
 * @param options - Options for quote generation
 * @returns An array of Quote objects
 */
async function getQuotes(options: Options): Promise<Quote[]> {
  const spinner = ora('Searching for Dylan wisdom...').start();
  
  try {
    // Get all available songs and shuffle them
    const allSongs = getDylanSongs();
    const shuffledSongs = [...allSongs].sort(() => 0.5 - Math.random());
    
    // Determine how many songs to process (at least 100 or as many as available)
    const songsToProcess = Math.min(
      Math.max(MINIMUM_SONGS_TO_PROCESS, options.numQuotes * 6), 
      shuffledSongs.length
    );
    
    // Select songs to process
    const selectedSongs = shuffledSongs.slice(0, songsToProcess);
    spinner.text = `Analyzing ${selectedSongs.length} Dylan songs...`;
    
    // Process songs in batches to avoid overwhelming the API
    const batches: string[][] = [];
    for (let i = 0; i < selectedSongs.length; i += SONG_BATCH_SIZE) {
      batches.push(selectedSongs.slice(i, i + SONG_BATCH_SIZE));
    }
    
    // Process all batches sequentially
    const allQuotes: Quote[] = [];
    for (let i = 0; i < batches.length; i++) {
      spinner.text = `Processing songs batch ${i+1}/${batches.length}...`;
      
      // Process each batch in parallel
      const quotesPromises = batches[i].map(song => getQuotesFromSong(song));
      const batchResults = await Promise.all(quotesPromises);
      
      // Add to our collection
      allQuotes.push(...batchResults.flat());
    }
    
    // Filter out any problematic quotes and ensure we have the song title
    const validQuotes = allQuotes.filter(q => q?.text && q?.songTitle && q?.score > 0);
    
    spinner.text = `Analyzing ${validQuotes.length} potential quotes...`;
    
    // Group quotes by song to ensure diversity
    const quotesBySong = new Map<string, Quote[]>();
    validQuotes.forEach(quote => {
      if (!quotesBySong.has(quote.songTitle)) {
        quotesBySong.set(quote.songTitle, []);
      }
      quotesBySong.get(quote.songTitle)!.push(quote);
    });
    
    spinner.text = 'Running multi-factor analysis on quotes...';
    
    // -- STAGE 1: Select the best quote from each song --
    // For each song, apply our multi-factor scoring system
    const bestQuotesBySong: Quote[] = [];
    
    quotesBySong.forEach((quotes, songTitle) => {
      // Apply our advanced scoring algorithm to rank quotes within each song
      const scoredQuotes = quotes.map(quote => {
        // Calculate base scores
        const wisdomScore = quote.score;
        const rhymeScore = detectRhyme(quote.text);
        
        // Calculate additional features
        const wordCount = quote.text.split(/\s+/).length;
        const wordLengthScore = Math.min(1, wordCount / MAX_WORDS); // Favor longer quotes but not too long
        
        // Check for interesting linguistic patterns
        const hasAlliteration = /(\b\w).*\s+\1/i.test(quote.text); // Simple check for alliteration
        const hasRepetition = /(\b\w+\b).*\1/i.test(quote.text); // Look for repeated words
        const hasContrast = /\b(but|yet|however|although|though|while|whereas)\b/i.test(quote.text);
        
        // Calculate uniqueness - quotes with uncommon words score higher
        const commonWords = new Set(['the', 'and', 'a', 'to', 'of', 'in', 'is', 'it', 'you', 'that', 'was', 'for', 'on', 'are', 'with', 'as', 'I', 'his', 'they', 'at']);
        const words = quote.text.toLowerCase().split(/\W+/).filter(w => w.length > 0);
        const uniqueWords = words.filter(w => !commonWords.has(w));
        let uniquenessScore = uniqueWords.length / words.length;
        
        // Bonus for universal truths (sentences with "all," "every," "never," "always")
        const universalWords = ["all", "every", "never", "always", "none", "nothing", "everything"];
        for (const word of universalWords) {
          if (quote.text.toLowerCase().includes(` ${word} `)) {
            uniquenessScore += 0.2;
          }
        }
        
        // Features that might indicate a quotable line
        const startsWithPronoun = /^(I|You|We|They|He|She)/i.test(quote.text.trim());
        const endsWithPunctuation = /[.!?]$/.test(quote.text.trim());
        const hasEmotionalWord = /(love|hate|fear|joy|sad|happy|feel|heart|soul|spirit|mind|dream)/i.test(quote.text);
        
        // Combine all factors with appropriate weights into a composite score
        const compositeScore = (
          wisdomScore * 3 +               // Base wisdom (0-10) - heavily weighted
          rhymeScore * 2.5 +              // Rhyming (0-1) - strongly weighted
          wordLengthScore * 1.2 +         // Length preference (0-1)
          uniquenessScore * 1 +           // Word uniqueness (0-1)
          (hasAlliteration ? 0.2 : 0) +   // Bonus for stylistic elements
          (hasRepetition ? 0.15 : 0) +
          (hasContrast ? 0.3 : 0) +
          (startsWithPronoun ? 0.1 : 0) +
          (endsWithPunctuation ? 0.1 : 0) +
          (hasEmotionalWord ? 0.25 : 0)
        );
        
        return {
          ...quote,
          compositeScore
        };
      });
      
      // Sort by composite score
      scoredQuotes.sort((a, b) => {
        // Safely handle undefined composite scores (should never happen, but TypeScript needs it)
        const aScore = a.compositeScore || 0;
        const bScore = b.compositeScore || 0;
        return bScore - aScore;
      });
      
      // Add the top quote from each song
      if (scoredQuotes.length > 0) {
        bestQuotesBySong.push(scoredQuotes[0]);
      }
    });
    
    spinner.text = 'Selecting final quotes using semantic diversity...';
    
    // -- STAGE 2: Select a diverse set of high-quality quotes --
    // Sort all best quotes by their composite score
    bestQuotesBySong.sort((a, b) => {
      // Safely handle undefined composite scores (should never happen, but TypeScript needs it)
      const aScore = a.compositeScore || 0;
      const bScore = b.compositeScore || 0;
      return bScore - aScore;
    });
    
    // Take a pool of top candidates - more than we need to ensure diversity
    const candidatePool = bestQuotesBySong.slice(0, Math.min(options.numQuotes * 3, bestQuotesBySong.length));
    
    // Initialize selected quotes with the best one
    const selectedQuotes: Quote[] = candidatePool.length > 0 ? [candidatePool[0]] : [];
    const remainingCandidates = candidatePool.slice(1);
    
    // Add quotes that are diverse from what we've already selected
    while (selectedQuotes.length < options.numQuotes && remainingCandidates.length > 0) {
      // Calculate diversity score for each remaining candidate relative to selected quotes
      const scoredCandidates = remainingCandidates.map(candidate => {
        // Calculate how different this quote is from already selected quotes
        const diversityScores = selectedQuotes.map(selected => {
          // Simple text-based diversity measure (could be enhanced with semantic analysis)
          const commonWords = new Set();
          const candidateWords = new Set(candidate.text.toLowerCase().split(/\W+/).filter(w => w.length > 2));
          const selectedWords = new Set(selected.text.toLowerCase().split(/\W+/).filter(w => w.length > 2));
          
          // Count words that appear in both quotes
          let commonCount = 0;
          for (const word of candidateWords) {
            if (selectedWords.has(word)) {
              commonCount++;
              commonWords.add(word);
            }
          }
          
          // Calculate Jaccard similarity (intersection / union)
          const union = candidateWords.size + selectedWords.size - commonWords.size;
          const similarity = union > 0 ? commonWords.size / union : 0;
          
          // Return diversity (inverse of similarity)
          return 1 - similarity;
        });
        
        // Average diversity across all selected quotes
        const avgDiversity = diversityScores.reduce((sum, score) => sum + score, 0) / diversityScores.length;
        
        // Combine quality and diversity
        const qualityWeight = 0.6;
        const diversityWeight = 0.4;
        const finalScore = ((candidate.compositeScore || 0) * qualityWeight) + (avgDiversity * 5 * diversityWeight);
        
        return {
          quote: candidate,
          diversityScore: avgDiversity,
          finalScore
        };
      });
      
      // Sort by final score (quality + diversity)
      scoredCandidates.sort((a, b) => b.finalScore - a.finalScore);
      
      // Add the best candidate to selected quotes
      if (scoredCandidates.length > 0) {
        selectedQuotes.push(scoredCandidates[0].quote);
        
        // Remove the selected candidate from the remaining pool
        const selectedIndex = remainingCandidates.findIndex(c => c.text === scoredCandidates[0].quote.text);
        if (selectedIndex !== -1) {
          remainingCandidates.splice(selectedIndex, 1);
        }
      } else {
        break;
      }
    }
    
    // Return the selected quotes in a random order for variety
    const shuffledResult = [...selectedQuotes].sort(() => 0.5 - Math.random());
    
    spinner.succeed(`Found some exceptional Dylanesque wisdom from ${selectedQuotes.length} different songs`);
    return shuffledResult;
  } catch (error) {
    spinner.fail('Failed to find wisdom');
    console.error('Error:', error);
    return [];
  }
}

/**
 * Format quote text with traditional song lyric breaks
 * @param text - The raw quote text
 * @returns Formatted text with line breaks
 */
function formatPoeticText(text: string): string {
  // Clean up any existing line breaks or extra whitespace
  const cleanedText = text.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
  
  // Split on strong punctuation (sentences)
  const sentences = cleanedText.split(/(?<=[.!?])\s+/);
  let formattedLines: string[] = [];
  
  for (let i = 0; i < sentences.length; i++) {
    const sentence = sentences[i].trim();
    if (!sentence) continue;
    
    // Check for connective words that would make good break points
    const connectives = ['and', 'but', 'or', 'yet', 'so', 'for', 'nor', 'while', 'although', 'because'];
    let bestBreakIndex = -1;
    
    // Try to find natural break points based on conjunctions
    for (const connective of connectives) {
      // Look for " word " to avoid parts of other words
      const pattern = new RegExp(`\\s${connective}\\s`, 'i');
      const match = sentence.match(pattern);
      
      // TypeScript safety check
      if (match && match.index !== undefined && match.index > 10 && match.index < sentence.length - 15) {
        // Found a good break point
        bestBreakIndex = match.index;
        break;
      }
    }
    
    // Check if it's a very long sentence that should be broken up
    if (sentence.length > 40) {
      if (bestBreakIndex > 0) {
        // Break at the connective word
        const firstPart = sentence.substring(0, bestBreakIndex).trim();
        // Start the second part with the connective word
        const secondPart = sentence.substring(bestBreakIndex).trim();
        
        formattedLines.push(firstPart);
        formattedLines.push(`  ${secondPart}`);
      } else {
        // Try to break on punctuation
        const phrases = sentence.split(/(?<=[,;:])\s+/);
        
        if (phrases.length > 1) {
          // We have good natural break points
          for (let j = 0; j < phrases.length; j++) {
            const phrase = phrases[j].trim();
            if (!phrase) continue;
            
            // Indent every other line for a lyrical feel
            if (formattedLines.length % 2 === 1) {
              formattedLines.push(`  ${phrase}`);
            } else {
              formattedLines.push(phrase);
            }
          }
        } else {
          // No good punctuation breaks, so break on word boundaries at reasonable length
          const words = sentence.split(' ');
          let currentLine = '';
          const targetLength = 30; // Target around 30 characters per line
          
          for (let j = 0; j < words.length; j++) {
            const word = words[j];
            
            if (currentLine.length + word.length + 1 > targetLength && currentLine.length > 0) {
              // Line would be too long, add current line and start a new one
              if (formattedLines.length % 2 === 1) {
                formattedLines.push(`  ${currentLine}`);
              } else {
                formattedLines.push(currentLine);
              }
              currentLine = word;
            } else {
              // Add to current line
              currentLine = currentLine.length === 0 ? word : `${currentLine} ${word}`;
            }
          }
          
          // Add the last line if anything remains
          if (currentLine.length > 0) {
            if (formattedLines.length % 2 === 1) {
              formattedLines.push(`  ${currentLine}`);
            } else {
              formattedLines.push(currentLine);
            }
          }
        }
      }
    } else if (sentence.length > 30) {
      // Medium-length sentence - try to split into two lines at a natural point
      const commaIndex = sentence.indexOf(',');
      const semicolonIndex = sentence.indexOf(';');
      const colonIndex = sentence.indexOf(':');
      
      // Find the best break point (if any)
      let breakPoint = -1;
      if (commaIndex > 10 && commaIndex < sentence.length - 10) {
        breakPoint = commaIndex + 1; // +1 to include the comma
      } else if (semicolonIndex > 10 && semicolonIndex < sentence.length - 10) {
        breakPoint = semicolonIndex + 1;
      } else if (colonIndex > 10 && colonIndex < sentence.length - 10) {
        breakPoint = colonIndex + 1;
      }
      
      if (breakPoint > 0) {
        // We found a good natural break point
        const firstPart = sentence.substring(0, breakPoint).trim();
        const secondPart = sentence.substring(breakPoint).trim();
        
        formattedLines.push(firstPart);
        formattedLines.push(`  ${secondPart}`);
      } else if (bestBreakIndex > 0) {
        // Break at the connective word
        const firstPart = sentence.substring(0, bestBreakIndex).trim();
        const secondPart = sentence.substring(bestBreakIndex).trim();
        
        formattedLines.push(firstPart);
        formattedLines.push(`  ${secondPart}`);
      } else {
        // No good punctuation break, try to find a natural word break near the middle
        const words = sentence.split(' ');
        let firstHalf = '';
        let secondHalf = '';
        const midpoint = Math.ceil(sentence.length / 2);
        let currentLength = 0;
        
        for (let j = 0; j < words.length; j++) {
          const word = words[j];
          if (currentLength + word.length <= midpoint) {
            firstHalf += (firstHalf ? ' ' : '') + word;
            currentLength += word.length + (firstHalf ? 1 : 0);
          } else {
            secondHalf += (secondHalf ? ' ' : '') + word;
          }
        }
        
        if (firstHalf && secondHalf) {
          formattedLines.push(firstHalf);
          formattedLines.push(`  ${secondHalf}`);
        } else {
          // Fallback if we couldn't split well
          formattedLines.push(sentence);
        }
      }
    } else {
      // Short sentences can stay intact
      formattedLines.push(sentence);
    }
  }
  
  // Join the lines with newlines
  return formattedLines.join('\n');
}

/**
 * Wrap text to a certain width
 * @param text - Text to wrap
 * @param width - Width to wrap to
 * @returns Array of wrapped lines
 */
function wrapText(text: string, width: number): string[] {
  // First, split by existing line breaks
  const paragraphs = text.split('\n');
  const lines: string[] = [];
  
  // For each paragraph, wrap to the target width
  for (const paragraph of paragraphs) {
    // If paragraph is empty, just add an empty line
    if (paragraph.trim() === '') {
      lines.push('');
      continue;
    }
    
    // Split the paragraph into words
    const words = paragraph.split(' ');
    let currentLine = '';
    
    // Build lines word by word
    for (const word of words) {
      // Check if adding this word would exceed the width
      if (currentLine.length + word.length + 1 <= width) {
        // Add the word to the current line
        currentLine += (currentLine ? ' ' : '') + word;
      } else {
        // Line would be too long, push current line and start a new one
        lines.push(currentLine);
        currentLine = word;
      }
    }
    
    // Push the last line if it's not empty
    if (currentLine) {
      lines.push(currentLine);
    }
  }
  
  return lines;
}

/**
 * Display a formatted quote with its source
 * @param quote - The quote object containing text and song title
 * @param theme - The display theme to use
 */
function displayQuote(quote: Quote, theme: string = 'classic', debug: boolean = false): void {
  // Format the quote text with line breaks
  const formattedText = formatPoeticText(quote.text);
  
  if (debug) {
    // In debug mode, display the formatted text with line breaks preserved,
    // but without the decorative box or styling
    const lines = formattedText.split('\n');
    console.log(''); // Add an empty line for spacing
    for (const line of lines) {
      console.log(line);
    }
    console.log(''); // Add spacing
    console.log(chalk.gray(`— Bob Dylan, "${quote.songTitle}"`));
    console.log(''); // Add spacing after the quote
    return;
  }
  
  // Define box dimensions
  const boxWidth = 70;
  const contentWidth = boxWidth - 4; // Account for borders and padding
  
  // Get theme colors
  const colors = getThemeColors(theme);
  
  // Create box top border
  const topBorder = '╭' + '─'.repeat(boxWidth - 2) + '╮';
  const bottomBorder = '╰' + '─'.repeat(boxWidth - 2) + '╯';
  
  // Split the formatted text into lines
  const lines = formattedText.split('\n');
  
  // Create padded content lines with left and right borders
  const contentLines = lines.map(line => {
    // Add left and right padding and borders
    const paddedLine = '│ ' + line + ' '.repeat(Math.max(0, contentWidth - line.length)) + ' │';
    return paddedLine;
  });
  
  // Add attribution line
  const attribution = `— Bob Dylan, "${quote.songTitle}"`;
  const paddedAttribution = '│ ' + attribution + ' '.repeat(Math.max(0, contentWidth - attribution.length)) + ' │';
  
  // Add empty line before the attribution
  const emptyLine = '│ ' + ' '.repeat(contentWidth) + ' │';
  
  // Apply colors and print the box
  console.log(colors.border(topBorder));
  
  // Print content lines with optional gradient coloring
  if (colors.gradient) {
    // Apply a subtle gradient effect to the quote text
    for (let i = 0; i < contentLines.length; i++) {
      const lineColor = i % 2 === 0 ? colors.quote : chalk.bold.cyan;
      console.log(colors.border('│ ') + lineColor(contentLines[i].slice(2, -2)) + colors.border(' │'));
    }
  } else {
    // Standard coloring
    contentLines.forEach(line => {
      console.log(colors.border(line.slice(0, 2)) + colors.quote(line.slice(2, -2)) + colors.border(line.slice(-2)));
    });
  }
  
  // Print empty line and attribution
  console.log(colors.border(emptyLine));
  console.log(colors.border(paddedAttribution.slice(0, 2)) + colors.attribution(paddedAttribution.slice(2, -2)) + colors.border(paddedAttribution.slice(-2)));
  
  // Print bottom border
  console.log(colors.border(bottomBorder));
}

/**
 * Display the app header with styling
 * @param theme - The display theme to use
 */
function displayHeader(theme: string = 'classic'): void {
  let titleColor, subtitleColor;
  
  switch (theme.toLowerCase()) {
    case 'vibrant':
      titleColor = chalk.bold.yellow;
      subtitleColor = chalk.green;
      console.log(chalk.magenta(dylanAsciiArt));
      break;
    case 'minimal':
      titleColor = chalk.white;
      subtitleColor = chalk.gray;
      break;
    default: // classic
      titleColor = chalk.blue;
      subtitleColor = chalk.blue;
  }
  
  console.log(
    titleColor(
      figlet.textSync('Dylan Quotes')
    )
  );
  console.log(subtitleColor('Wisdom from the voice of a generation\n'));
}

/**
 * Get theme-specific colors
 * @param theme - The theme name
 * @returns Object with color functions for different elements
 */
function getThemeColors(theme: string = 'classic') {
  // Default theme (classic)
  let colors = {
    border: chalk.cyan,
    title: chalk.blue,
    quote: chalk.bold.cyan,
    attribution: chalk.italic,
    gradient: false
  };
  
  switch (theme.toLowerCase()) {
    case 'vibrant':
      colors = {
        border: chalk.magenta,
        title: chalk.bold.yellow,
        quote: chalk.bold.white,
        attribution: chalk.italic.green,
        gradient: true
      };
      break;
    case 'minimal':
      colors = {
        border: chalk.gray,
        title: chalk.white,
        quote: chalk.white,
        attribution: chalk.italic.gray,
        gradient: false
      };
      break;
    // 'classic' is the default, already set
  }
  
  return colors;
}

/**
 * Main function to run the program
 */
async function main() {
  program.parse(process.argv);
  const options = program.opts();
  
  // Display the header with chosen theme
  displayHeader(options.theme as string);
  
  try {
    const numQuotes = parseInt(options.number as string) || DEFAULT_NUM_QUOTES;
    const quotes = await getQuotes({ numQuotes, theme: options.theme as string, debug: options.debug });
    
    if (quotes.length === 0) {
      console.log(chalk.yellow("Couldn't find any suitable quotes. Try running the program again."));
      return;
    }
    
    // Add a small delay between quotes for effect
    for (let i = 0; i < quotes.length; i++) {
      displayQuote(quotes[i], options.theme as string, options.debug);
      if (i < quotes.length - 1) {
        // Add a small pause between quotes
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

// ASCII art of Bob Dylan
const dylanAsciiArt = `
    _______
   /       \\
  |  o   o  |
  |    ∧    |
  |  \\___/  |
   \\_______/
  ___/___\\___
 /           \\
/             \\
|             |
|    DYLAN    |
|_____________|
`;

/**
 * Run the program
 */
main();
