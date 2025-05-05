# Dylan Quotes CLI

A command-line tool that generates random, meaningful, and pithy quotes from Bob Dylan songs.

## Features

- Retrieves actual Bob Dylan lyrics using the lyrics.ovh API
- Uses an advanced "LLM-lite" algorithm to analyze hundreds of songs for the best quotes
- Multi-factor scoring system evaluates wisdom, rhyme patterns, uniqueness, and linguistic quality
- Semantic diversity selection ensures variety in quotes
- Formats quotes to resemble traditional song lyrics with natural line breaks and indentation
- Identifies and prioritizes quotes with rhyming phrases
- Analyzes a comprehensive catalog of 150+ Dylan songs spanning his entire career
- Beautiful terminal output with multiple theme options
- Bob Dylan ASCII art visualization
- Option to generate multiple quotes at once

## Installation

1. Clone or download this repository
2. Install the dependencies:

```bash
npm install
```

3. Build the TypeScript code:

```bash
npm run build
```

4. Optionally, link the package globally:

```bash
npm link
```

## Usage

Generate a random Dylan quote:

```bash
# If you installed globally with npm link
dylan-quotes

# Otherwise use
npm start
```

Generate multiple quotes:

```bash
dylan-quotes -n 3
# or
npm start -- -n 3
```

Change the display theme:

```bash
dylan-quotes -t vibrant
# Available themes: classic, vibrant, minimal
```

Use debug mode for raw quote text:

```bash
dylan-quotes -d
# or with multiple quotes
dylan-quotes -n 3 -d
```

Combine options:

```bash
dylan-quotes -n 2 -t vibrant
```

## Development

Run the tool without building:

```bash
npm run dev
```

## How It Works

This tool:
1. Uses a comprehensive catalog of 150+ Bob Dylan songs spanning his entire career
2. Retrieves the full lyrics using the lyrics.ovh API
3. Processes hundreds of songs in batches for efficient API usage
4. Uses an "LLM-lite" algorithm to analyze and score potential quotes based on:
   - Philosophical concepts (truth, life, freedom, etc.)
   - Emotional depth (love, heart, fear, etc.)
   - Metaphorical language (road, wind, river, etc.)
   - Rhyming patterns and poetic structure
   - Linguistic features (alliteration, repetition, contrast)
   - Word uniqueness and semantic diversity
5. Selects quotes using a multi-factor, multi-stage process:
   - First identifies the best quote from each song
   - Then selects quotes with the best balance of quality and diversity
6. Formats quotes to resemble traditional song lyrics with natural line breaks
7. Presents the highest-scoring quotes with their source song

## Limitations

- The lyrics.ovh API may have rate limits or occasional downtime
- Not all Bob Dylan lyrics may be available in the API database
- The wisdom extraction algorithm is based on heuristics and may not catch every profound quote
- Processing hundreds of songs can take some time, especially with network delays

## License

MIT
