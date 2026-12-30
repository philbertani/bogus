import {promises as fs} from 'fs'


class LetterFrequencyAnalyzer {
  
  numLetters = 0;
  freqs = {};
  probabilities = {};
  rndMap = [];
  validSymbols;
  letterCounts={VALID:0,INVALID:0}

  constructor( {validSymbols} ) {
    if (validSymbols) this.validSymbols = this.toMap(validSymbols);
  }

  toMap(arr) {
    const _map = {};
    for (let i=0; i<arr.length; i++) {
      _map[arr[i]] = 1;
    }
    return _map;
  }

  addLetters(word) {

    if ( !word) return;

    // letter.toLowerCase should work for any UTF-8
    for ( let i=0; i<word.length; i++) {
      const letter = word[i];
      if ( !this.freqs[letter]) this.freqs[letter] = 1;
      else  ( this.freqs[letter] ++ ); 
    }
  }

  computeProbabilities() {
    if ( !this.validSymbols ) {
      //assume every symbol in the dictionary is valid - bad idea
      this.validSymbols = this.toMap(Object.keys(this.freqs));
    }

    let validLetterCount = 0;
    const allLetters = Object.keys(this.freqs).sort();
    for (const letter of allLetters) {
      const validity = this.validSymbols[letter] ? "VALID" : "INVALID";
      this.letterCounts[validity] += this.freqs[letter];
    }

    for (const letter of allLetters) {
      this.probabilities[letter] = this.freqs[letter]/this.letterCounts["VALID"];
    }

    const rndBase = 1000;
    const rndMap = this.rndMap;
    let start = 0, end=0;
    //now create a map from 0 to 1000 where each letter is represented based on its probability
    //we will choose a random number from 0 to 10000 and use it it index this map
    for (const letter of allLetters) {
      const numInstances = Math.max(1, Math.round(this.probabilities[letter] * rndBase));
      
      //console.log(letter, numInstances);

      console.log(letter,start,numInstances);
      for (let i=start; i<(start+numInstances); i++ ) {
        rndMap.push(letter);  //the letter will appear proportional to its probability
      }

      start += numInstances + 1; 

    }

    // we may wind up with an array slightly longer than 100 because we round up
    // the smallest probabilities to 1 to make sure to get at least 1 letter
    // but bogus.js uses max index of array when scaling random numbers so we are good to go

    //console.log(this.probabilities);

    //this.rndMap.map( (x,i)=>console.log(i,x,this.probabilities[x]));
    //process.exit();


  }

}

export function loadDictionary(cb) {

  const loadData = async (cb) => {

    //const { russianWords, russianDefs, russianLetterDist } = await loadEnRuJustSplit();

    const { portugueseWords, portugueseDefs, portugueseLetterDist} = await loadPortugueseDict();

    const { russianWords, russianDefs, russianLetterDist } = await loadRussianDict();

    const { words, definitions, letterDist } = await loadDict();
    console.log("num words is:", words.length);
    cb(); //execute the callback

    const { hebrewWords, hebrewDefinitions } = await loadHebrewDict();

    const { spanishWords, spanishDefs, spanishLooseWords, spanishLooseDefs } = await loadSpanish();

    const { italianWords, italianDefs } = await loadItalian();

    return { 
            english:{ words, definitions, letterDist },
            hebrew:{ words:hebrewWords, definitions:hebrewDefinitions},
            spanish:{ words:spanishWords, definitions:spanishDefs },
            spanishLoose:{ words:spanishLooseWords, definitions:spanishLooseDefs},
            italian: { words:italianWords, definitions:italianDefs},
            russian: { words:russianWords, definitions:russianDefs, letterDist:russianLetterDist},
            portuguese: { words:portugueseWords, definitions:portugueseDefs, letterDist:portugueseLetterDist}
          };
  };

  const Alphabet={};
  Alphabet.english = [
    'A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R'
    ,'S','T','U','V','W','X','Y','Z'];

  
  Alphabet.russian_upcase = [
    'А', 'б', 'в', 'г', 'д', 'е', 'ё', 'ж', 'з', 'и', 'й', 'к', 
    'л', 'м', 'н', 'о', 'п', 'р', 'с', 'т', 'у', 'ф', 'х', 'ц', 
    'ч', 'ш', 'щ', 'ъ', 'ы', 'ь', 'э', 'ю', 'я'
  ];

  // need to specify the locale to RU when sorting
  // LC_ALL=ru_RU.UTF-8 sort russian.utf-8  > russian_sorted.txt

  Alphabet.russian_lowcase = [
    'а', 'б', 'в', 'г', 'д', 'е', 'ё', 'ж', 'з', 'и', 'й', 'к', 
    'л', 'м', 'н', 'о', 'п', 'р', 'с', 'т', 'у', 'ф', 'х', 'ц', 
    'ч', 'ш', 'щ', 'ъ', 'ы', 'ь', 'э', 'ю', 'я'
  ];

  Alphabet.portuguese_lowcase = [
    'a','b','c','d','e','f','g','h','i','j','k',
    'l','m','n','o','p','q','r','s','t','u','v',
    'w','x','y','z'
  ]

  const loadDict = async () => {
    try {
      const dictText = await fs.readFile("./lotsOfWords.txt", "utf-8");
      const defs = dictText.replace(/\r/g, "").split(/\n/); //making sure to remove carriage controls first

      const words = [];
      const definitions = [];

      const ANAL = new LetterFrequencyAnalyzer(Alphabet["english"]);

      for (let i=0; i<defs.length; i++) {
        const [word,meaning] = defs[i].split(/\t/);
        words.push(word);
        ANAL.addLetters(word);

        definitions.push(word+":"+meaning);
      }

      ANAL.computeProbabilities();
      console.log(ANAL.probabilities);

      //throw("balls");

      console.log(words[5],definitions[5])
      return { words, definitions, letterDist: ANAL.rndMap };

      //assuming already sorted
    } catch (error) {
      throw error;
    }
  };

  function toLower( word, validMap ) {

    if ( !word ) {
      return {lower:word,valid:false};
    }

    let lowerCaseWord = '';
    let isValid = true;

    for (const letter of word) {
      lowerCaseWord += letter.toLowerCase();

      isValid &&= (validMap?.[letter] ?? false);  // cute trick

      //isValid = isValid && !!validMap[letter];  //this forces boolean
      //if ( !letter ) { isValid &= false; }
      //else { isValid &= Object.hasOwn(validMap,letter); }

      isValid &&= word.length > 2;

    }
    return {lower:lowerCaseWord,valid:isValid};
  }

  const checkWords = (words, validSymbols) => {

    const allLowerCaseWords = [];
    const notLower = [];
    const invalidWords = [];
    const validWords = [];

    const validMap = {};
    //convert to map for fast lookup
    for (const letter of validSymbols) {
      validMap[letter] = 1;
    }

    for (const wordx of words) {

      let word = wordx;
      if (word.at(-1) == ',' )  word = wordx.slice(0,-1);
      if (word.at(-1) == ';' )  word = wordx.slice(0,-1);

      const {lower:lcase,valid} = toLower(word, validMap);

      if ( !valid ) {
        invalidWords.push(word);
      }
      else {
        validWords.push(word);
      }

      if ( word !== lcase ) {
        //keep track of words that are not all lowercase
        notLower.push(word);
      }

      allLowerCaseWords.push( lcase );

    }

    console.log( "valid: ",validWords.length, " invalid: ", invalidWords.length, " not lower: ", notLower.length );

    return validWords;
  }

  const loadEnRuJustSplit = async() => {
    const allText = await fs.readFile("./en-ru.txt", "utf-8");
    const elems = allText.split(' ');
    console.log(elems.length);
    let validWords = checkWords(elems, Alphabet["russian_lowcase"]);

    //validWords.sort();

    const sortedUniqueWords= [...new Set(validWords)].sort((a, b) => a.localeCompare(b,'ru'));


    console.log('num valid words: ',sortedUniqueWords.length);

    const ANAL = new LetterFrequencyAnalyzer( Alphabet["russian_lowcase"] );

    for (const word of sortedUniqueWords) {
      ANAL.addLetters(word);
    }

    ANAL.computeProbabilities();
    console.log(ANAL.probabilities);

    // write out the russian words
    const data = sortedUniqueWords.join('\n');
    
    await fs.writeFile('./russian-extract.txt', data, 'utf8');
    
    return {russianWords: sortedUniqueWords, russianDefs:[...sortedUniqueWords], russianLetterDist: ANAL.rndMap }
      
  }

  const loadENRU = async() => {
    try {
      const allText = await fs.readFile("./en-ru.txt", "utf-8");

      const defs = allText.split(/_____/);

      // defs[1568] is abaca - the first real word - start here 
      console.log('starting processing at element #1568');

      for (let i=1572; i<defs.length; i++) {

        const def = defs[i];

        const lines = def.replace(/\r/g, "").split(/\n/);

        const notEmpty = [];
        for (const line of lines) {
          // the first non empty line is the English word
          if (line) {
            notEmpty.push(line);
          }
        }

        const englishDef = notEmpty[0];

        const start = notEmpty[1];

        let goodDef = false;
        let russianWords = '';
        let actualRussianWordsStart = -1;

        //there should be an english pronunciation in []
        const leftBracket = start.indexOf('[');
        if (leftBracket > -1) {
          const rightBracket = start.indexOf(']');
          if (rightBracket > -1) {

            goodDef = true;

            let remaining = start.substring(rightBracket+1);

            const elems = remaining.split(' ');
          
            // find the first elem that is not null and does not start with _

            let inParen = false;
            for (let i=0; i<elems.length; i++) {
              const word = elems[i];
              if (!word) continue;
              if (word[0] == '_' || word == 'от') continue;

              if ( word[0] == '(' ) {
                //find the matching )
                inParen = true;
                continue;
              }

              if (inParen && word.at(-1)==')') {
                inParen = false;
                continue;
              }
              else if (inParen) {
                continue;
              }

              actualRussianWordsStart = i;
              russianWords = elems;
              break;

            }

          }
        }

        if ( !goodDef ) {
          console.log('strange formatting: ', def);
          break;
        }

        if ( actualRussianWordsStart > -1 ) {
          //everything is on one line
          console.log(russianWords);
        }
        

      }

    }
    catch (error) {
      throw error;
    }

  }

  const loadPortugueseDict = async() => {

    //we are ignoring that portguese has multiple ways of pronouncing vowels
    //when diacrit marks are added, or at least this word list is missing them

    try {

      const dictText = await fs.readFile("./portuguese-word-list.txt", "utf-8");

      const words = dictText.replace(/\r/g, "").split(/\n/); //making sure to remove carriage controls first
      
      const ANAL = new LetterFrequencyAnalyzer( Alphabet["portuguese_lowcase"] );

      for (const word of words) {
        ANAL.addLetters(word);
      }

      ANAL.computeProbabilities();
      console.log(ANAL.probabilities);

      // we want to sort the portuguese in english alphabet order - so for example c, and ç are the same
      const sortedWords = words.sort();

      //return { words, definitions, letterDist: ANAL.rndMap };
      return {portugueseWords: sortedWords, 
              portugueseDefs:[...sortedWords], 
              portugueseLetterDist: ANAL.rndMap }
      
    } catch (error) {
      throw error;
    }

  }


  const loadRussianDict = async() => {

    // the Russian word list has a bunch of words with dashes and dots
    // also it has around 21k proper names which are capitalized
    // we only want words that are just all lower case with no non alphabetic symbols for now

    try {

      //const dictText = await fs.readFile("./russian.utf-8", "utf-8");
      const dictText = await fs.readFile("./russian_wordlist.txt", "utf-8");

      const words = dictText.replace(/\r/g, "").split(/\n/); //making sure to remove carriage controls first
      
      const validWords = checkWords(words, Alphabet["russian_lowcase"]);

      const ANAL = new LetterFrequencyAnalyzer( Alphabet["russian_lowcase"] );

      for (const word of validWords) {
        ANAL.addLetters(word);
      }

      ANAL.computeProbabilities();
      console.log(ANAL.probabilities);

      //return { words, definitions, letterDist: ANAL.rndMap };
      return {russianWords: validWords, russianDefs:[...validWords], russianLetterDist: ANAL.rndMap }
      
    } catch (error) {
      throw error;
    }

  }

  const loadHebrewDict = async () => {
    try {
      const dictText = await fs.readFile("./hebrew.txt", "utf-8");
      const words = dictText.replace(/\r/g, "").split(/\n/); //making sure to remove carriage controls first

      const definitions = [...words];
 
      console.log('hebrew',words[5],definitions[5])

      console.log('Hebrew Words:', words.length);

      return { hebrewWords:words, hebrewDefinitions:definitions };

      //assuming already sorted

    } catch (error) {
      throw error;
    }
  };


  function addToStats(word,stats) {
    let numLetters = 0;
    const letters = Array.from(word);
    for ( const letter of letters) {
      numLetters ++;
      if ( !stats[letter]) stats[letter] = 1;
      else  ( stats[letter] ++ ); 
    }
    return numLetters;
  }

  function removeQuote(str) {
    return str.replace(/"/g,'');
  }

  async function loadSpanishCSV(words,defs) {

    const header = {
      infinitive: 0,
      infinitive_english: 1,
      mood: 2,
      mood_english: 3,
      tense: 4,
      tense_english: 5,
      verb_english: 6,
      form_1s: 7,
      form_2s: 8,
      form_3s: 9,
      form_1p: 10,
      form_2p: 11,
      form_3p: 12,
      gerund: 13,
      gerund_english: 14,
      pastparticiple: 15,
      pastparticiple_english: 16,
    };

    const spanishForms = [
      "form_1s",
      "form_2s",
      "form_3s",
      "form_1p",
      "form_2p",
      "form_3p"
    ]

    //ignore records that have compound verb tenses
    //we just need the past participle and the gerund
    const ignoreTenses = {
      "Present Perfect": 1,
      "Future Perfect": 1,
      "Past Perfect": 1,
      "Preterite (Archaic)": 1,
      "Conditional Perfect": 1,
      "Present Perfect": 1,
      "Future Perfect": 1,
      "Past Perfect": 1,
    };

    const ignoreMoods = {
      "Imperative Negative": 1,
    };

    const tenseHeader = "tense_english";
    const moodHeader = "mood_english";
    const verbHead = "verb_english";

    //let's add the tense_english, verb_english along with the form_* to the definitions for each form
    //example: abandono , 1s:I abandon,am abandoning

    try {
      const csvText = await fs.readFile("./spanish_verbs.csv", "utf-8");
      const lines = csvText.replace(/\r/g, "").split(/\n/);

      const delim = '","';
      //there may be commas in the quoted fields so use ","  as the separator
      const colNames = lines[0].split(delim);

      //the first and last fields will have extra quotations, get rid of them
      const last = colNames.length - 1;
      colNames[0] = removeQuote(colNames[0]);
      colNames[last] = removeQuote(colNames[last]);

      console.log(colNames);

      let count=0;
      let ignoreCount = 0;
      let errCount = 0;

      //const words = {},
      //  defs = {};

      for (let i = 1; i < lines.length; i++) {
        const columns = lines[i].split(delim);

        //console.log(columns.length,lines[i]);

        if (columns.length < 16) {
          errCount ++;
          console.log('ERROR',columns,lines[i],"line #",i);
        }
        else if (
          ignoreTenses[columns[header.tense_english]] ||
          ignoreMoods[columns[header.mood_english]]
        ) {
          ignoreCount++;
        } else {

          count ++;
          const  last = columns.length - 1;
          columns[0] = removeQuote(columns[0]);
          columns[last] = removeQuote(columns[last]);

          const inf = columns[header.infinitive].toLocaleUpperCase();
          words[inf] = 1;
          defs[inf] = columns[header.infinitive_english];

          const gerund = columns[header.gerund].toLocaleUpperCase();
          words[gerund] = 1;
          defs[gerund] = "gerund:" + columns[header.gerund_english];

          const pp = columns[header.pastparticiple].toLocaleUpperCase();
          words[pp] = 1;
          defs[pp] = "past particple:" + columns[header.pastparticiple_english];

          for (const form of spanishForms) {
            const word = columns[header[form]].toLocaleUpperCase();
            words[word] = 1;
            defs[word] = columns[header.tense_english] + "," + form + ":" + columns[header.infinitive_english];
          }
        }
      }

      console.log("Num Good Records",count);
      console.log("Num Records Ignored", ignoreCount);
      console.log("Errors",errCount);

      //throw('shit');
      //return {words,defs};

    } catch (err) {
      console.log("something aweful happened loading spanish_verbs.csv", err);
      throw err;
    }
  }

  function italianFilter(word, stats) {
    //there are funky characters > 122 which I don't know what to do with so ignore them

    //there are a few words that have qq: soqquadrare  (actually just one verb)

    let unknown = false;
    const count = "count";

    if ( !stats[count] ) stats[count] = 0;

    for (const letter of word) {
      if ( letter.charCodeAt(0) > 122 || isNaN(letter.charCodeAt(0)) ) {
        unknown = true;
        stats[count] ++ ;
      }

      if ( !stats[letter] ) stats[letter] = 0;
      stats[letter] ++;

    }

    return unknown ? null : word;

  }

  async function loadItalian() {
    const words={}, defs={}, stats={};
    await loadSimpleWordList("./italian.txt",{words,defs,stats,filter:italianFilter});

    const italianWords = Object.keys(words).sort();
    const italianDefs = [...italianWords];

    console.log('italian stats',stats);
    console.log('italian words:',italianWords.length);

    return {italianWords, italianDefs};

  }

  async function loadSimpleWordList(filename,args) {
    try {
      const wordListFile = await fs.readFile(filename, "utf-8");
      const lines = wordListFile.replace(/\r/g, "").split(/\n/); 

      const words = args.words ? args.words : {};
      const defs  = args.defs ? args.defs : {};
      const stats = args.stats ? args.stats : null;
      const filter = args.filter ? args.filter : null;

      let alreadyInList=0;
      for (let i=0; i<lines.length; i++) {
        const word = lines[i].toLocaleUpperCase();
        
        const filteredWord = filter ? filter(word, stats) : word;
        
        if ( filteredWord == null) {
          //we may want to skip the word as well as change some characters
        }
        else if ( words.hasOwnProperty(filteredWord)) {
          alreadyInList ++
        }
        else {
          words[filteredWord] = 1;
          defs[filteredWord] = filteredWord;  //just set the definition to the word since we have no other info but need it
        }

      }

    }
    catch (err) {
      console.log('error loading simple word list',filename,err);
    }
  }
    

  async function loadSpanish() {
    try {

      //don't over write definitions that already exist when we add to these maps
      //const {words, defs} = await loadSpanishCSV();

      const dictText = await fs.readFile("./spanish.txt", "utf-8");
      const lines = dictText.replace(/\r/g, "").split(/\n/); //making sure to remove carriage controls first

      const words={}, defs={};
  
      let j = 0;

      while (lines[j] && j< 4e5) {

        const info = lines[j].split(/\|/);
        const numRecs = parseFloat(info[1]);

        //console.log(j,lines[j],numRecs,info[1]);

        if (!isNaN(numRecs)) {
          const word = info[0];
          let def = "";

          const moreWords = [];
          for (let i = 0; i < numRecs; i++) {
            def += lines[j + 1 + i];
            moreWords.push( ...lines[j + 1 + i].split(/\|/) );
          }

          for (let i=0; i<moreWords.length; i++) {

            const words2 = moreWords[i];
            if ( words2[0]==="-" || words2[0]==="(") {
              //skip it
            }
            else {
              let finalWord = words2;

              if ( words2.includes('(')) {
                finalWord = words2.split(/\(/)[0];
              }

              const upcase = finalWord.toLocaleUpperCase()
              words[upcase] ? words[upcase] ++ : words[upcase] = 1;
              defs[upcase] = word;
      
            }
          }

          const upcase = word.toLocaleUpperCase();
          words[upcase] ? words[upcase] ++ : words[upcase] = 1;
          defs[upcase] = def;
   
          j += numRecs + 1;
        }
        else {
          break;
        }
    
      }
      
      //add to the words and defs objects - keyed by word

      console.log( "words before", Object.keys(words).length);

      await loadSimpleWordList("./spanish_words.txt", {words,defs} );

      console.log("words after simple list", Object.keys(words).length);
      console.log("luna",words['LUNA']);

      await loadSpanishCSV(words,defs);

      console.log( "words after verbs", Object.keys(words).length);

      const stats={};
      let numLetters=0;
      for ( const word of Object.keys(words)) {
        numLetters += addToStats(word, stats);
      }

      //we need sorted arrays for the main program
      const sortedWords = Object.keys(words).sort();
      const sortedDefs = [];

      const letterMap = {Á:"A", É:"E", Í:"I", Ó:"O", Ú:"U", Ü:"U" };
      const spanishLooseWords = [];
      const spanishLooseDefs = [];
      const tmpWords = [];

      //mapping the letters messes up the sort order!!
      for (const word of sortedWords) {
        const looseWord = mapLetters(word, letterMap);
        tmpWords.push(looseWord);
      }

      //jeez - I could have just used words{} map instead of words[] array and bsearch
      for (const word of tmpWords.sort()) {
        spanishLooseWords.push(word);
        spanishLooseDefs.push( word + "," + defs[word])
        sortedDefs.push( defs[word] );
      }

      console.log("Spanish Words:",sortedWords.length);
      console.log("Spanish loose Words:",looseCount);

      return {spanishWords:sortedWords,spanishDefs:sortedDefs,spanishLooseWords, spanishLooseDefs};

    } catch (error) {
      throw error;
    }

  }

  let looseCount = 0;
  function mapLetters(word, letterMap) {
    let looseWord = "";
    let loose = 0;


    for (const letter of word) {
      if ( letterMap.hasOwnProperty(letter)) {
        looseWord += letterMap[letter];
        loose = 1;
      }
      else {
        looseWord += letter;
      }
    } 
    looseCount += loose;

    if (word == 'LUNA') console.log('found luna',word,looseWord);
    return looseWord;
  }

  return loadData(cb);
}
