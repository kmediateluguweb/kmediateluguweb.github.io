(function() {
    const prefix = 'UC';
    const inputEditor = document.getElementById(prefix + '-unicodeText');
    const outputEditor = document.getElementById(prefix + '-asciiText');
    const suggestions = document.getElementById(prefix + '-suggestions');
    const typingIndicator = document.getElementById(prefix + '-typingIndicator');
    const clearInputBtn = document.getElementById(prefix + '-clearInputBtn');
    const copyBtn = document.getElementById(prefix + '-copyBtn');
    const clearOutputBtn = document.getElementById(prefix + '-clearOutputBtn');
    const notification = document.getElementById(prefix + '-notification');
    const langGroup = document.getElementById(prefix + '-langGroup');
    const langButtons = langGroup.querySelectorAll('.' + prefix + '-lang-btn');
    const helpBtn = document.getElementById(prefix + '-helpBtn');
    const modal = document.getElementById(prefix + '-helpModal');
    const closeBtn = document.getElementById(prefix + '-closeBtn');
    const tabs = document.querySelectorAll('.' + prefix + '-tab');
    const tabContents = document.querySelectorAll('.' + prefix + '-tab-content');
    let translationTimeout = null;
    let isTranslating = !1;
    let lastValue = inputEditor.value;
    let notificationTimeout = null;

    function showNotification(message) {
        if (notificationTimeout) {
            clearTimeout(notificationTimeout)
        }
        notification.textContent = message;
        notification.classList.add('show');
        notificationTimeout = setTimeout(() => {
            notification.classList.remove('show')
        }, 3000)
    }

    clearInputBtn.addEventListener('click', () => {
        inputEditor.value = '';
        lastValue = '';
        suggestions.innerHTML = ''
    });
    copyBtn.addEventListener('click', () => {
        const text = outputEditor.value;
        if (!text) {
            showNotification('Nothing to copy!');
            return
        }
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text).then(() => {
                showNotification('Telugu text copied!')
            })
        } else {
            outputEditor.select();
            document.execCommand('copy');
            showNotification('Telugu text copied!')
        }
    });
    outputEditor.addEventListener('copy', () => {
        showNotification('Telugu text copied!')
    });
    clearOutputBtn.addEventListener('click', () => {
        outputEditor.value = '';
        outputEditor.style.fontFamily = "'Anu_Telugu_Font', 'Arial Unicode MS', sans-serif"
    });
    if (helpBtn && modal && closeBtn) {
        helpBtn.onclick = function() {
            modal.style.display = 'block'
        }
        closeBtn.onclick = function() {
            modal.style.display = 'none'
        }
        window.onclick = function(event) {
            if (event.target == modal) {
                modal.style.display = 'none'
            }
        }
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                tabs.forEach(t => t.classList.remove(prefix + '-active'));
                tabContents.forEach(tc => tc.classList.remove(prefix + '-active'));
                tab.classList.add(prefix + '-active');
                const tabId = tab.getAttribute('data-tab');
                document.getElementById(prefix + '-' + tabId).classList.add(prefix + '-active')
            })
        })
    }
    // Initialize button listeners after DOM is ready
    if (langButtons && langButtons.length > 0) {
        langButtons.forEach(button => {
            button.addEventListener('click', () => {
                langButtons.forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');
                if (button.dataset.lang === 'off') {
                    suggestions.innerHTML = ''
                }
                inputEditor.focus()
            })
        });
    }

    function getSelectedLang() {
        const activeButton = langGroup.querySelector('.' + prefix + '-lang-btn.active');
        return activeButton ? activeButton.dataset.lang : 'off'
    }

    function getCurrentWordInfo() {
        const text = inputEditor.value;
        const cursorPos = inputEditor.selectionStart;
        const textBeforeCursor = text.substring(0, cursorPos);
        let wordStart = textBeforeCursor.lastIndexOf(' ') + 1;
        let lineStart = textBeforeCursor.lastIndexOf('\n') + 1;
        wordStart = Math.max(wordStart, lineStart);
        const currentWord = text.substring(wordStart, cursorPos);
        return {
            word: currentWord,
            start: wordStart,
            end: cursorPos,
            cursorPos: cursorPos
        }
    }
    async function commitTranslation(word, startPos, charAdded) {
        const selectedLang = getSelectedLang();
        if (selectedLang === 'off' || !word) {
            return
        }
        isTranslating = !0;
        typingIndicator.classList.add('active');
        try {
            const url = `https://inputtools.google.com/request?text=${encodeURIComponent(word)}&itc=${selectedLang}-t-i0-und&num=5&cp=0&cs=1&ie=utf-8&oe=utf-8&app=demopage`;
            const response = await fetch(url);
            const data = await response.json();
            let translation = word;
            if (data && data[1] && data[1][0] && data[1][0][1] && data[1][0][1].length > 0) {
                translation = data[1][0][1][0]
            }
            const text = inputEditor.value;
            const beforeWord = text.substring(0, startPos);
            const afterWord = text.substring(startPos + word.length);
            const newText = beforeWord + translation + afterWord;
            const newCursorPos = beforeWord.length + translation.length + charAdded.length;
            inputEditor.value = newText;
            inputEditor.setSelectionRange(newCursorPos, newCursorPos);
            suggestions.innerHTML = ''
        } catch (error) {
            console.error('Transliteration error:', error)
        } finally {
            isTranslating = !1;
            typingIndicator.classList.remove('active');
            lastValue = inputEditor.value
        }
    }
    async function fetchSuggestions() {
        const selectedLang = getSelectedLang();
        if (selectedLang === 'off') {
            suggestions.innerHTML = '';
            return
        }
        const wordInfo = getCurrentWordInfo();
        const word = wordInfo.word.trim();
        if (!word || !/^[a-zA-Z]+$/.test(word)) {
            suggestions.innerHTML = '';
            return
        }
        if (isTranslating) return;
        isTranslating = !0;
        typingIndicator.classList.add('active');
        try {
            const url = `https://inputtools.google.com/request?text=${encodeURIComponent(word)}&itc=${selectedLang}-t-i0-und&num=5&cp=0&cs=1&ie=utf-8&oe=utf-8&app=demopage`;
            const response = await fetch(url);
            const data = await response.json();
            let translations = [];
            if (data && data[1] && data[1][0] && data[1][0][1]) {
                translations = data[1][0][1]
            }
            displaySuggestions(translations, wordInfo.start, word)
        } catch (error) {
            console.error('Suggestion fetch error:', error);
            displaySuggestions([], wordInfo.start, word)
        } finally {
            isTranslating = !1;
            typingIndicator.classList.remove('active')
        }
    }

    function insertTextAtCursor(textToInsert) {
        const text = inputEditor.value;
        const pos = inputEditor.selectionStart;
        const newText = text.substring(0, pos) + textToInsert + text.substring(pos);
        inputEditor.value = newText;
        const newPos = pos + textToInsert.length;
        inputEditor.setSelectionRange(newPos, newPos);
        lastValue = newText
    }

    function displaySuggestions(translations, wordStart, englishWord) {
        suggestions.innerHTML = '';
        translations.forEach((trans) => {
            const chip = document.createElement('div');
            chip.className = prefix + '-suggestion-chip';
            chip.textContent = trans;
            chip.addEventListener('click', () => {
                replaceWithSuggestion(trans, wordStart)
            });
            suggestions.appendChild(chip)
        });
        if (englishWord) {
            const chip = document.createElement('div');
            chip.className = prefix + '-suggestion-chip english-chip';
            chip.textContent = englishWord;
            chip.addEventListener('click', () => {
                replaceWithSuggestion(englishWord, wordStart)
            });
            suggestions.appendChild(chip)
        }
    }

    function replaceWithSuggestion(translation, originalWordStart) {
        const text = inputEditor.value;
        const cursorPos = inputEditor.selectionStart;
        const textBeforeCursor = text.substring(0, cursorPos);
        let wordStart = textBeforeCursor.lastIndexOf(' ') + 1;
        let lineStart = textBeforeCursor.lastIndexOf('\n') + 1;
        wordStart = Math.max(wordStart, lineStart);
        const textAfterCursor = text.substring(cursorPos);
        let wordEnd = textAfterCursor.search(/[\s\n]/);
        if (wordEnd === -1) wordEnd = textAfterCursor.length;
        wordEnd = cursorPos + wordEnd;
        const beforeWord = text.substring(0, wordStart);
        const afterWord = text.substring(wordEnd);
        const newText = beforeWord + translation + ' ' + afterWord;
        const newCursorPos = beforeWord.length + translation.length + 1;
        inputEditor.value = newText;
        inputEditor.setSelectionRange(newCursorPos, newCursorPos);
        inputEditor.focus();
        suggestions.innerHTML = '';
        lastValue = newText
    }
    inputEditor.addEventListener('input', () => {
        const currentValue = inputEditor.value;
        const selectedLang = getSelectedLang();
        if (selectedLang === 'off') {
            suggestions.innerHTML = '';
            lastValue = currentValue;
            return
        }
        if (translationTimeout) {
            clearTimeout(translationTimeout)
        }
        const charTyped = currentValue.length > lastValue.length ? currentValue.charAt(inputEditor.selectionStart - 1) : '';
        if (charTyped === ' ' || charTyped === '\n') {
            const textBeforeChar = currentValue.substring(0, inputEditor.selectionStart - 1);
            let wordStart = textBeforeChar.lastIndexOf(' ') + 1;
            let lineStart = textBeforeChar.lastIndexOf('\n') + 1;
            wordStart = Math.max(wordStart, lineStart);
            const word = textBeforeChar.substring(wordStart).trim();
            if (word && /^[a-zA-Z]+$/.test(word)) {
                commitTranslation(word, wordStart, charTyped);
                return
            }
        }
        const wordInfo = getCurrentWordInfo();
        if (wordInfo.word && /^[a-zA-Z]+$/.test(wordInfo.word)) {
            translationTimeout = setTimeout(() => {
                fetchSuggestions()
            }, 300)
        } else {
            suggestions.innerHTML = ''
        }
        lastValue = currentValue
    });
    let vowels = {
        3074: String.fromCharCode(0x2B),
        3077: String.fromCharCode(0x6E),
        3078: String.fromCharCode(0x80),
        3079: String.fromCharCode(0x82),
        3080: String.fromCharCode(0x87),
        3081: String.fromCharCode(0x96),
        3082: String.fromCharCode(0x7D),
        3086: String.fromCharCode(0x62),
        3087: String.fromCharCode(0x40),
        3088: String.fromCharCode(0xD7),
        3090: String.fromCharCode(0xFF),
        3091: String.fromCharCode(0x7A),
        3092: String.fromCharCode(0x57),
    }
    let extensions = {
        3093: String.fromCharCode(0xD8),
        3094: String.fromCharCode(0x89),
        3095: String.fromCharCode(0x5A),
        3096: String.fromCharCode(0xE9),
        3097: String.fromCharCode(0x5F),
        3098: String.fromCharCode(0xCC),
        3099: String.fromCharCode(0xCC) + String.fromCharCode(0xDB),
        3100: String.fromCharCode(0xA8),
        3101: String.fromCharCode(0x5F),
        3102: String.fromCharCode(0xE3),
        3103: String.fromCharCode(0xBC),
        3104: String.fromCharCode(0xF7),
        3105: String.fromCharCode(0xA6),
        3106: String.fromCharCode(0x5F),
        3107: String.fromCharCode(0x92),
        3108: String.fromCharCode(0xEF),
        3109: String.fromCharCode(0x9C),
        3110: String.fromCharCode(0xDD),
        3111: String.fromCharCode(0xC6),
        3112: String.fromCharCode(0x95),
        3113: "",
        3114: String.fromCharCode(0xCE),
        3115: String.fromCharCode(0xCE) + String.fromCharCode(0xDB),
        3116: String.fromCharCode(0xD2),
        3117: String.fromCharCode(0xD2) + String.fromCharCode(0xDB),
        3118: String.fromCharCode(0x88),
        3119: String.fromCharCode(0xAB),
        3120: String.fromCharCode(0xE7),
        3121: String.fromCharCode(0x5F),
        3122: String.fromCharCode(0xA2),
        3123: String.fromCharCode(0xDF),
        3124: "",
        3125: String.fromCharCode(0xC7),
        3126: String.fromCharCode(0xF4),
        3127: String.fromCharCode(0xFC),
        3128: String.fromCharCode(0xE0),
        3129: String.fromCharCode(0xBD),
    }
    let consonants = {
        3093: {
            base: String.fromCharCode(0xC5) + String.fromCharCode(0xB7),
            symbols: {
                3134: String.fromCharCode(0xC5) + String.fromCharCode(0x91),
                3135: String.fromCharCode(0xC5) + String.fromCharCode(0x8D),
                3136: String.fromCharCode(0xC5) + String.fromCharCode(0xA1),
                3137: String.fromCharCode(0xC5) + String.fromCharCode(0xB7) + String.fromCharCode(0x94),
                3138: String.fromCharCode(0xC5) + String.fromCharCode(0xB7) + String.fromCharCode(0x4C),
                3142: String.fromCharCode(0xC2) + String.fromCharCode(0xBF),
                3143: String.fromCharCode(0xB9) + String.fromCharCode(0xBF),
                3144: String.fromCharCode(0xC2) + String.fromCharCode(0xBF) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0xBF) + String.fromCharCode(0x3D),
                3147: String.fromCharCode(0xBF) + String.fromCharCode(0xC3),
                3148: String.fromCharCode(0xBF) + String.fromCharCode(0x9A),
                3149: String.fromCharCode(0xBF) + String.fromCharCode(0xF9)
            }
        },
        3094: {
            base: String.fromCharCode(0x4B),
            symbols: {
                3134: String.fromCharCode(0x55) + String.fromCharCode(0xB2),
                3135: String.fromCharCode(0xCF),
                3136: String.fromCharCode(0x46),
                3137: String.fromCharCode(0x4B) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0x4B) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0x55) + String.fromCharCode(0xC9) + String.fromCharCode(0xD5),
                3143: String.fromCharCode(0x55) + String.fromCharCode(0xF1),
                3144: String.fromCharCode(0x55) + String.fromCharCode(0xC9) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0x55) + String.fromCharCode(0xA4),
                3147: String.fromCharCode(0x55) + String.fromCharCode(0xCB),
                3148: String.fromCharCode(0x55) + String.fromCharCode(0x85),
                3149: String.fromCharCode(0x55) + String.fromCharCode(0xD9)
            }
        },
        3095: {
            base: String.fromCharCode(0x3E) + String.fromCharCode(0xB7),
            symbols: {
                3134: String.fromCharCode(0x3E) + String.fromCharCode(0xB1),
                3135: String.fromCharCode(0xD0),
                3136: String.fromCharCode(0x5E),
                3137: String.fromCharCode(0x3E) + String.fromCharCode(0xB7) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0x3E) + String.fromCharCode(0xB7) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0xC2) + String.fromCharCode(0x3E),
                3143: String.fromCharCode(0xB9) + String.fromCharCode(0x3E),
                3144: String.fromCharCode(0xC2) + String.fromCharCode(0x3E) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0x3E) + String.fromCharCode(0x3D),
                3147: String.fromCharCode(0x3E) + String.fromCharCode(0xC3),
                3148: String.fromCharCode(0x3E) + String.fromCharCode(0x9A),
                3149: String.fromCharCode(0x3E) + String.fromCharCode(0xB4)
            }
        },
        3096: {
            base: String.fromCharCode(0x7C) + String.fromCharCode(0x98) + String.fromCharCode(0x9F) + String.fromCharCode(0x54),
            symbols: {
                3134: String.fromCharCode(0x7C) + String.fromCharCode(0x98) + String.fromCharCode(0x9F) + String.fromCharCode(0xD6),
                3135: String.fromCharCode(0x7C) + String.fromCharCode(0x98) + String.fromCharCode(0xBE) + String.fromCharCode(0x54),
                3136: String.fromCharCode(0x7C) + String.fromCharCode(0x98) + String.fromCharCode(0xD3) + String.fromCharCode(0x54),
                3137: String.fromCharCode(0x7C) + String.fromCharCode(0x98) + String.fromCharCode(0x9F) + String.fromCharCode(0x54) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0x7C) + String.fromCharCode(0x98) + String.fromCharCode(0x9F) + String.fromCharCode(0x54) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0x99) + String.fromCharCode(0x7C) + String.fromCharCode(0x98) + String.fromCharCode(0x54),
                3143: String.fromCharCode(0x9D) + String.fromCharCode(0x7C) + String.fromCharCode(0x98) + String.fromCharCode(0x54),
                3144: String.fromCharCode(0x99) + String.fromCharCode(0x7C) + String.fromCharCode(0x98) + String.fromCharCode(0x54) + String.fromCharCode(0xAE),
                3146: String.fromCharCode(0x7C) + String.fromCharCode(0x98) + String.fromCharCode(0x9F) + String.fromCharCode(0x54) + String.fromCharCode(0xA4),
                3147: String.fromCharCode(0x7C) + String.fromCharCode(0x98) + String.fromCharCode(0x9F) + String.fromCharCode(0x54) + String.fromCharCode(0xCB),
                3148: String.fromCharCode(0x7C) + String.fromCharCode(0x98) + String.fromCharCode(0x9F) + String.fromCharCode(0x54) + String.fromCharCode(0xF2),
                3149: String.fromCharCode(0x7C) + String.fromCharCode(0x98) + String.fromCharCode(0x74) + String.fromCharCode(0x54)
            }
        },
        3098: {
            base: String.fromCharCode(0x23) + String.fromCharCode(0xE1),
            symbols: {
                3134: String.fromCharCode(0x23) + String.fromCharCode(0x90),
                3135: String.fromCharCode(0xBA),
                3136: String.fromCharCode(0x4E),
                3137: String.fromCharCode(0x23) + String.fromCharCode(0xE1) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0x23) + String.fromCharCode(0xE1) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0x23) + String.fromCharCode(0xEE),
                3143: String.fromCharCode(0x23) + String.fromCharCode(0xFB),
                3144: String.fromCharCode(0x23) + String.fromCharCode(0xEE) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0x23) + String.fromCharCode(0x3D),
                3147: String.fromCharCode(0x23) + String.fromCharCode(0xC3),
                3148: String.fromCharCode(0x23) + String.fromCharCode(0xEA),
                3149: String.fromCharCode(0x23) + String.fromCharCode(0x59)
            }
        },
        3099: {
            base: String.fromCharCode(0x23) + String.fromCharCode(0xF3) + String.fromCharCode(0xE1),
            symbols: {
                3134: String.fromCharCode(0x23) + String.fromCharCode(0xF3) + String.fromCharCode(0x90),
                3135: String.fromCharCode(0xBA) + String.fromCharCode(0xF3),
                3136: String.fromCharCode(0x4E) + String.fromCharCode(0xF3),
                3137: String.fromCharCode(0x23) + String.fromCharCode(0xF3) + String.fromCharCode(0xE1) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0x23) + String.fromCharCode(0xF3) + String.fromCharCode(0xE1) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0x23) + String.fromCharCode(0xF3) + String.fromCharCode(0xEE),
                3143: String.fromCharCode(0x23) + String.fromCharCode(0xF3) + String.fromCharCode(0xFB),
                3144: String.fromCharCode(0x23) + String.fromCharCode(0xF3) + String.fromCharCode(0xEE) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0x23) + String.fromCharCode(0xF3) + String.fromCharCode(0x3D),
                3147: String.fromCharCode(0x23) + String.fromCharCode(0xF3) + String.fromCharCode(0xC3),
                3148: String.fromCharCode(0x23) + String.fromCharCode(0xF3) + String.fromCharCode(0xEA),
                3149: String.fromCharCode(0x23) + String.fromCharCode(0xF3) + String.fromCharCode(0x59)
            }
        },
        3100: {
            base: String.fromCharCode(0xC8),
            symbols: {
                3134: String.fromCharCode(0x43) + String.fromCharCode(0xB2),
                3135: String.fromCharCode(0x9B),
                3136: String.fromCharCode(0x4A),
                3137: String.fromCharCode(0x45),
                3138: String.fromCharCode(0x70),
                3142: String.fromCharCode(0x43) + String.fromCharCode(0xC9),
                3143: String.fromCharCode(0x43) + String.fromCharCode(0xF1),
                3144: String.fromCharCode(0x43) + String.fromCharCode(0xC9) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0x43) + String.fromCharCode(0xA4),
                3147: String.fromCharCode(0x43) + String.fromCharCode(0xCB),
                3148: String.fromCharCode(0x43) + String.fromCharCode(0x85),
                3149: String.fromCharCode(0x43) + String.fromCharCode(0xD9)
            }
        },
        3101: {
            base: String.fromCharCode(0x73) + String.fromCharCode(0xC1) + String.fromCharCode(0x61),
            symbols: {
                3134: String.fromCharCode(0x73) + String.fromCharCode(0xC1) + String.fromCharCode(0x61) + String.fromCharCode(0x6E),
                3135: String.fromCharCode(0x5D) + String.fromCharCode(0x61),
                3136: String.fromCharCode(0xAF) + String.fromCharCode(0x61),
                3137: String.fromCharCode(0x73) + String.fromCharCode(0xC1) + String.fromCharCode(0x61) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0x73) + String.fromCharCode(0xC1) + String.fromCharCode(0x61) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0xC2) + String.fromCharCode(0x73) + String.fromCharCode(0x61),
                3143: String.fromCharCode(0xB9) + String.fromCharCode(0x73) + String.fromCharCode(0x61),
                3144: String.fromCharCode(0xC2) + String.fromCharCode(0x73) + String.fromCharCode(0x61) + String.fromCharCode(0xAE),
                3146: String.fromCharCode(0xC2) + String.fromCharCode(0x73) + String.fromCharCode(0x61) + String.fromCharCode(0x54),
                3147: String.fromCharCode(0xC2) + String.fromCharCode(0x73) + String.fromCharCode(0x61) + String.fromCharCode(0xB2),
                3148: String.fromCharCode(0x73) + String.fromCharCode(0xC1) + String.fromCharCode(0x61) + String.fromCharCode(0xF2),
                3149: String.fromCharCode(0x73) + String.fromCharCode(0x59) + String.fromCharCode(0x61)
            }
        },
        3103: {
            base: String.fromCharCode(0x66),
            symbols: {
                3134: String.fromCharCode(0x7B) + String.fromCharCode(0xB2),
                3135: String.fromCharCode(0x7B) + String.fromCharCode(0xEC),
                3136: String.fromCharCode(0x7B) + String.fromCharCode(0xA1),
                3137: String.fromCharCode(0xB3) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0xB3) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0x66) + String.fromCharCode(0xC9),
                3143: String.fromCharCode(0x66) + String.fromCharCode(0xF1),
                3144: String.fromCharCode(0x66) + String.fromCharCode(0xC9) + String.fromCharCode(0xAE),
                3146: String.fromCharCode(0x7B) + String.fromCharCode(0xA4),
                3147: String.fromCharCode(0x7B) + String.fromCharCode(0xCB),
                3148: String.fromCharCode(0x7B) + String.fromCharCode(0x85),
                3149: String.fromCharCode(0x7B) + String.fromCharCode(0xD9)
            }
        },
        3104: {
            base: String.fromCharCode(0x73) + String.fromCharCode(0xC4) + String.fromCharCode(0xC1),
            symbols: {
                3134: String.fromCharCode(0x73) + String.fromCharCode(0xC4) + String.fromCharCode(0x90),
                3135: String.fromCharCode(0x5D) + String.fromCharCode(0xC4),
                3136: String.fromCharCode(0xAF) + String.fromCharCode(0xC4),
                3137: String.fromCharCode(0x73) + String.fromCharCode(0xC4) + String.fromCharCode(0xC1) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0x73) + String.fromCharCode(0xC4) + String.fromCharCode(0xC1) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0xC2) + String.fromCharCode(0x73) + String.fromCharCode(0xC4),
                3143: String.fromCharCode(0xB9) + String.fromCharCode(0x73) + String.fromCharCode(0xC4),
                3144: String.fromCharCode(0xC2) + String.fromCharCode(0x73) + String.fromCharCode(0xC4) + String.fromCharCode(0xd5),
                3146: String.fromCharCode(0x73) + String.fromCharCode(0xC4) + String.fromCharCode(0x3D),
                3147: String.fromCharCode(0x73) + String.fromCharCode(0xC4) + String.fromCharCode(0xC3),
                3148: String.fromCharCode(0x73) + String.fromCharCode(0xC4) + String.fromCharCode(0x9A),
                3149: String.fromCharCode(0x73) + String.fromCharCode(0xC4) + String.fromCharCode(0x59)
            }
        },
        3105: {
            base: String.fromCharCode(0x26) + String.fromCharCode(0xE1),
            symbols: {
                3134: String.fromCharCode(0x26) + String.fromCharCode(0x86),
                3135: String.fromCharCode(0x26) + String.fromCharCode(0x8D),
                3136: String.fromCharCode(0x26) + String.fromCharCode(0x9E),
                3137: String.fromCharCode(0x26) + String.fromCharCode(0x83) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0x26) + String.fromCharCode(0x83) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0x26) + String.fromCharCode(0xEE),
                3143: String.fromCharCode(0x26) + String.fromCharCode(0xFB),
                3144: String.fromCharCode(0x26) + String.fromCharCode(0xEE) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0x26) + String.fromCharCode(0x3D),
                3147: String.fromCharCode(0x26) + String.fromCharCode(0xC3),
                3148: String.fromCharCode(0x26) + String.fromCharCode(0xEA),
                3149: String.fromCharCode(0x26) + String.fromCharCode(0x8E)
            }
        },
        3106: {
            base: String.fromCharCode(0x26) + String.fromCharCode(0xF3) + String.fromCharCode(0x83),
            symbols: {
                3134: String.fromCharCode(0x26) + String.fromCharCode(0xF3) + String.fromCharCode(0x86),
                3135: String.fromCharCode(0x26) + String.fromCharCode(0xF3) + String.fromCharCode(0x8D),
                3136: String.fromCharCode(0x26) + String.fromCharCode(0xF3) + String.fromCharCode(0x9E),
                3137: String.fromCharCode(0x26) + String.fromCharCode(0xF3) + String.fromCharCode(0x83) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0x26) + String.fromCharCode(0xF3) + String.fromCharCode(0x83) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0x26) + String.fromCharCode(0xF3) + String.fromCharCode(0xEE),
                3143: String.fromCharCode(0x26) + String.fromCharCode(0xF3) + String.fromCharCode(0xFB),
                3144: String.fromCharCode(0x26) + String.fromCharCode(0xF3) + String.fromCharCode(0xEE) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0x26) + String.fromCharCode(0xF3) + String.fromCharCode(0x3D),
                3147: String.fromCharCode(0x26) + String.fromCharCode(0xF3) + String.fromCharCode(0xC3),
                3148: String.fromCharCode(0x26) + String.fromCharCode(0xF3) + String.fromCharCode(0xEA),
                3149: String.fromCharCode(0x26) + String.fromCharCode(0xF3) + String.fromCharCode(0x8E)
            }
        },
        3107: {
            base: String.fromCharCode(0x44),
            symbols: {
                3134: String.fromCharCode(0x44) + String.fromCharCode(0xB2),
                3135: String.fromCharCode(0x44) + String.fromCharCode(0xEC),
                3136: String.fromCharCode(0x44) + String.fromCharCode(0xA1),
                3137: String.fromCharCode(0x44) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0x44) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0x44) + String.fromCharCode(0xC9),
                3143: String.fromCharCode(0x44) + String.fromCharCode(0xF1),
                3144: String.fromCharCode(0x44) + String.fromCharCode(0xC9) + String.fromCharCode(0xAE),
                3146: String.fromCharCode(0x44) + String.fromCharCode(0x3D),
                3147: String.fromCharCode(0x44) + String.fromCharCode(0xC3),
                3148: String.fromCharCode(0x44) + String.fromCharCode(0x85),
                3149: String.fromCharCode(0x44) + String.fromCharCode(0x59)
            }
        },
        3108: {
            base: String.fromCharCode(0xD4) + String.fromCharCode(0xE1),
            symbols: {
                3134: String.fromCharCode(0xD4) + String.fromCharCode(0x90),
                3135: String.fromCharCode(0xDC),
                3136: String.fromCharCode(0x72),
                3137: String.fromCharCode(0xD4) + String.fromCharCode(0xE1) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0xD4) + String.fromCharCode(0xE1) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0xD4) + String.fromCharCode(0xEE),
                3143: String.fromCharCode(0xD4) + String.fromCharCode(0xFB),
                3144: String.fromCharCode(0xD4) + String.fromCharCode(0xEE) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0xD4) + String.fromCharCode(0x3D),
                3147: String.fromCharCode(0xD4) + String.fromCharCode(0xC3),
                3148: String.fromCharCode(0xD4) + String.fromCharCode(0xEA),
                3149: String.fromCharCode(0xD4) + String.fromCharCode(0x59)
            }
        },
        3109: {
            base: String.fromCharCode(0x3C) + String.fromCharCode(0xB8) + String.fromCharCode(0xE1),
            symbols: {
                3134: String.fromCharCode(0x3C) + String.fromCharCode(0xB8) + String.fromCharCode(0x91),
                3135: String.fromCharCode(0x7E) + String.fromCharCode(0xB8),
                3136: String.fromCharCode(0x42) + String.fromCharCode(0xB8),
                3137: String.fromCharCode(0x3C) + String.fromCharCode(0xB8) + String.fromCharCode(0x8A) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0x3C) + String.fromCharCode(0xB8) + String.fromCharCode(0x8A) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0x3C) + String.fromCharCode(0xB8) + String.fromCharCode(0xEE),
                3143: String.fromCharCode(0x3C) + String.fromCharCode(0xB8) + String.fromCharCode(0xFB),
                3144: String.fromCharCode(0x3C) + String.fromCharCode(0xB8) + String.fromCharCode(0xEE) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0x3C) + String.fromCharCode(0xB8) + String.fromCharCode(0x3D),
                3147: String.fromCharCode(0x3C) + String.fromCharCode(0xB8) + String.fromCharCode(0xC3),
                3148: String.fromCharCode(0x3C) + String.fromCharCode(0xB8) + String.fromCharCode(0xEA),
                3149: String.fromCharCode(0x3C) + String.fromCharCode(0xB8) + String.fromCharCode(0x8E)
            }
        },
        3110: {
            base: String.fromCharCode(0x3C) + String.fromCharCode(0x8A),
            symbols: {
                3134: String.fromCharCode(0x3C) + String.fromCharCode(0x91),
                3135: String.fromCharCode(0x7E),
                3136: String.fromCharCode(0x42),
                3137: String.fromCharCode(0x3C) + String.fromCharCode(0x8A) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0x3C) + String.fromCharCode(0x8A) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0x3C) + String.fromCharCode(0xEE),
                3143: String.fromCharCode(0x3C) + String.fromCharCode(0xFB),
                3144: String.fromCharCode(0x3C) + String.fromCharCode(0xEE) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0x3C) + String.fromCharCode(0x3D),
                3147: String.fromCharCode(0x3C) + String.fromCharCode(0xC3),
                3148: String.fromCharCode(0x3C) + String.fromCharCode(0xEA),
                3149: String.fromCharCode(0x3C) + String.fromCharCode(0x8E)
            }
        },
        3111: {
            base: String.fromCharCode(0x3C) + String.fromCharCode(0xF3) + String.fromCharCode(0x8A),
            symbols: {
                3134: String.fromCharCode(0x3C) + String.fromCharCode(0xF3) + String.fromCharCode(0x91),
                3135: String.fromCharCode(0x7E) + String.fromCharCode(0xF3),
                3136: String.fromCharCode(0x42) + String.fromCharCode(0xF3),
                3137: String.fromCharCode(0x3C) + String.fromCharCode(0xF3) + String.fromCharCode(0x8A) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0x3C) + String.fromCharCode(0xF3) + String.fromCharCode(0x8A) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0x3C) + String.fromCharCode(0xF3) + String.fromCharCode(0xEE),
                3143: String.fromCharCode(0x3C) + String.fromCharCode(0xF3) + String.fromCharCode(0xFB),
                3144: String.fromCharCode(0x3C) + String.fromCharCode(0xF3) + String.fromCharCode(0xEE) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0x3C) + String.fromCharCode(0xF3) + String.fromCharCode(0x3D),
                3147: String.fromCharCode(0x3C) + String.fromCharCode(0xF3) + String.fromCharCode(0xC3),
                3148: String.fromCharCode(0x3C) + String.fromCharCode(0xF3) + String.fromCharCode(0xEA),
                3149: String.fromCharCode(0x3C) + String.fromCharCode(0xF3) + String.fromCharCode(0x8E)
            }
        },
        3112: {
            base: String.fromCharCode(0x71),
            symbols: {
                3134: String.fromCharCode(0x48) + String.fromCharCode(0x90),
                3135: String.fromCharCode(0x93),
                3136: String.fromCharCode(0xFA),
                3137: String.fromCharCode(0x71) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0x71) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0x48) + String.fromCharCode(0xEE),
                3143: String.fromCharCode(0x48) + String.fromCharCode(0xFB),
                3144: String.fromCharCode(0x48) + String.fromCharCode(0xEE) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0x48) + String.fromCharCode(0x3D),
                3147: String.fromCharCode(0x48) + String.fromCharCode(0xC3),
                3148: String.fromCharCode(0x48) + String.fromCharCode(0xEA),
                3149: String.fromCharCode(0x48) + String.fromCharCode(0x8E)
            }
        },
        3114: {
            base: String.fromCharCode(0x7C) + String.fromCharCode(0x9F),
            symbols: {
                3134: String.fromCharCode(0x62) + String.fromCharCode(0xCD),
                3135: String.fromCharCode(0x7C) + String.fromCharCode(0xBE),
                3136: String.fromCharCode(0x7C) + String.fromCharCode(0xD3),
                3137: String.fromCharCode(0x7C) + String.fromCharCode(0x9F) + String.fromCharCode(0xDA),
                3138: String.fromCharCode(0x7C) + String.fromCharCode(0x9F) + String.fromCharCode(0x50),
                3142: String.fromCharCode(0x99) + String.fromCharCode(0x7C),
                3143: String.fromCharCode(0x9D) + String.fromCharCode(0x7C),
                3144: String.fromCharCode(0x99) + String.fromCharCode(0x7C) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0x62) + String.fromCharCode(0xF5),
                3147: String.fromCharCode(0x62) + String.fromCharCode(0xFE),
                3148: String.fromCharCode(0x62) + String.fromCharCode(0xE5),
                3149: String.fromCharCode(0x7C) + String.fromCharCode(0x74)
            }
        },
        3115: {
            base: String.fromCharCode(0x7C) + String.fromCharCode(0x98) + String.fromCharCode(0x9F),
            symbols: {
                3134: String.fromCharCode(0x62) + String.fromCharCode(0x98) + String.fromCharCode(0xCD),
                3135: String.fromCharCode(0x7C) + String.fromCharCode(0x98) + String.fromCharCode(0xBE),
                3136: String.fromCharCode(0x7C) + String.fromCharCode(0x98) + String.fromCharCode(0xD3),
                3137: String.fromCharCode(0x7C) + String.fromCharCode(0x98) + String.fromCharCode(0x9F) + String.fromCharCode(0xDA),
                3138: String.fromCharCode(0x7C) + String.fromCharCode(0x98) + String.fromCharCode(0x9F) + String.fromCharCode(0x50),
                3142: String.fromCharCode(0x99) + String.fromCharCode(0x7C) + String.fromCharCode(0x98),
                3143: String.fromCharCode(0x9D) + String.fromCharCode(0x7C) + String.fromCharCode(0x98),
                3144: String.fromCharCode(0x99) + String.fromCharCode(0x7C) + String.fromCharCode(0x98) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0x62) + String.fromCharCode(0x98) + String.fromCharCode(0xF5),
                3147: String.fromCharCode(0x62) + String.fromCharCode(0x98) + String.fromCharCode(0xFE),
                3148: String.fromCharCode(0x62) + String.fromCharCode(0x98) + String.fromCharCode(0xE5),
                3149: String.fromCharCode(0x7C) + String.fromCharCode(0x98) + String.fromCharCode(0x74)
            }
        },
        3116: {
            base: String.fromCharCode(0x8B),
            symbols: {
                3134: String.fromCharCode(0x75) + String.fromCharCode(0xB2),
                3135: String.fromCharCode(0x5F),
                3136: String.fromCharCode(0x3B),
                3137: String.fromCharCode(0x8B) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0x8B) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0x75) + String.fromCharCode(0xC9),
                3143: String.fromCharCode(0x75) + String.fromCharCode(0xF1),
                3144: String.fromCharCode(0x75) + String.fromCharCode(0xC9) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0x75) + String.fromCharCode(0xA4),
                3147: String.fromCharCode(0x75) + String.fromCharCode(0xCB),
                3148: String.fromCharCode(0x75) + String.fromCharCode(0x85),
                3149: String.fromCharCode(0x8B) + String.fromCharCode(0xCA)
            }
        },
        3117: {
            base: String.fromCharCode(0x75) + String.fromCharCode(0xF3) + String.fromCharCode(0x84),
            symbols: {
                3134: String.fromCharCode(0x75) + String.fromCharCode(0xF3) + String.fromCharCode(0xB2),
                3135: String.fromCharCode(0x5F) + String.fromCharCode(0xF3),
                3136: String.fromCharCode(0x3B) + String.fromCharCode(0xF3),
                3137: String.fromCharCode(0x75) + String.fromCharCode(0xF3) + String.fromCharCode(0x84) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0x75) + String.fromCharCode(0xF3) + String.fromCharCode(0x84) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0x75) + String.fromCharCode(0xF3) + String.fromCharCode(0xC9),
                3143: String.fromCharCode(0x75) + String.fromCharCode(0xF3) + String.fromCharCode(0xF1),
                3144: String.fromCharCode(0x75) + String.fromCharCode(0xF3) + String.fromCharCode(0xC9) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0x75) + String.fromCharCode(0xF3) + String.fromCharCode(0xA4),
                3147: String.fromCharCode(0x75) + String.fromCharCode(0xF3) + String.fromCharCode(0xCB),
                3148: String.fromCharCode(0x75) + String.fromCharCode(0xF3) + String.fromCharCode(0x85),
                3149: String.fromCharCode(0x75) + String.fromCharCode(0xF3) + String.fromCharCode(0x84) + String.fromCharCode(0xCA)
            }
        },
        3118: {
            base: String.fromCharCode(0x65) + String.fromCharCode(0x54),
            symbols: {
                3134: String.fromCharCode(0x65) + String.fromCharCode(0xD6),
                3135: String.fromCharCode(0x24) + String.fromCharCode(0x54),
                3136: String.fromCharCode(0x4D) + String.fromCharCode(0x54),
                3137: String.fromCharCode(0x65) + String.fromCharCode(0x54) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0x65) + String.fromCharCode(0x54) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0x79) + String.fromCharCode(0xEE) + String.fromCharCode(0x54),
                3143: String.fromCharCode(0x79) + String.fromCharCode(0xFB) + String.fromCharCode(0x54),
                3144: String.fromCharCode(0x79) + String.fromCharCode(0xEE) + String.fromCharCode(0x54) + String.fromCharCode(0xAE),
                3146: String.fromCharCode(0x79) + String.fromCharCode(0xEE) + String.fromCharCode(0x54) + String.fromCharCode(0x54),
                3147: String.fromCharCode(0x79) + String.fromCharCode(0xEE) + String.fromCharCode(0xD6),
                3148: String.fromCharCode(0x65) + String.fromCharCode(0x54) + String.fromCharCode(0xF2),
                3149: String.fromCharCode(0x79) + String.fromCharCode(0x8E) + String.fromCharCode(0x54)
            }
        },
        3119: {
            base: String.fromCharCode(0x6A) + String.fromCharCode(0xE1) + String.fromCharCode(0xA7),
            symbols: {
                3134: String.fromCharCode(0x6A) + String.fromCharCode(0xE1) + String.fromCharCode(0xD6),
                3135: String.fromCharCode(0x73) + String.fromCharCode(0x54) + String.fromCharCode(0x54),
                3136: String.fromCharCode(0x73) + String.fromCharCode(0x54) + String.fromCharCode(0xD6),
                3137: String.fromCharCode(0x6A) + String.fromCharCode(0xE1) + String.fromCharCode(0x54) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0x6A) + String.fromCharCode(0xE1) + String.fromCharCode(0x54) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0x6A) + String.fromCharCode(0xEE) + String.fromCharCode(0x54),
                3143: String.fromCharCode(0x6A) + String.fromCharCode(0xFB) + String.fromCharCode(0x54),
                3144: String.fromCharCode(0x6A) + String.fromCharCode(0xEE) + String.fromCharCode(0xAE) + String.fromCharCode(0x54),
                3146: String.fromCharCode(0x6A) + String.fromCharCode(0xEE) + String.fromCharCode(0x54) + String.fromCharCode(0x54),
                3147: String.fromCharCode(0x6A) + String.fromCharCode(0xEE) + String.fromCharCode(0xD6),
                3148: String.fromCharCode(0x6A) + String.fromCharCode(0xE1) + String.fromCharCode(0x54) + String.fromCharCode(0xF2),
                3149: String.fromCharCode(0x6A) + String.fromCharCode(0x59) + String.fromCharCode(0x54)
            }
        },
        3120: {
            base: String.fromCharCode(0x73) + String.fromCharCode(0xE1),
            symbols: {
                3134: String.fromCharCode(0x73) + String.fromCharCode(0x90),
                3135: String.fromCharCode(0x5D),
                3136: String.fromCharCode(0xAF),
                3137: String.fromCharCode(0x73) + String.fromCharCode(0xC1) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0x73) + String.fromCharCode(0xC1) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0xC2) + String.fromCharCode(0x73),
                3143: String.fromCharCode(0xB9) + String.fromCharCode(0x73),
                3144: String.fromCharCode(0xC2) + String.fromCharCode(0x73) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0x73) + String.fromCharCode(0x3D),
                3147: String.fromCharCode(0x73) + String.fromCharCode(0xC3),
                3148: String.fromCharCode(0x73) + String.fromCharCode(0x9A),
                3149: String.fromCharCode(0x73) + String.fromCharCode(0x59)
            }
        },
        3122: {
            base: String.fromCharCode(0x5C),
            symbols: {
                3134: String.fromCharCode(0xFD) + String.fromCharCode(0xB2),
                3135: String.fromCharCode(0x2A),
                3136: String.fromCharCode(0xA9),
                3137: String.fromCharCode(0x5C) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0x5C) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0xFD) + String.fromCharCode(0xC9),
                3143: String.fromCharCode(0xFD) + String.fromCharCode(0xF1),
                3144: String.fromCharCode(0xFD) + String.fromCharCode(0xC9) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0xFD) + String.fromCharCode(0xA4),
                3147: String.fromCharCode(0xFD) + String.fromCharCode(0xCB),
                3148: String.fromCharCode(0xFD) + String.fromCharCode(0x85),
                3149: String.fromCharCode(0xFD) + String.fromCharCode(0xD9)
            }
        },
        3123: {
            base: String.fromCharCode(0xDE) + String.fromCharCode(0xF8),
            symbols: {
                3134: String.fromCharCode(0xDE) + String.fromCharCode(0xB2),
                3135: String.fromCharCode(0x5B),
                3136: String.fromCharCode(0xB0),
                3137: String.fromCharCode(0xDE) + String.fromCharCode(0xF8) + String.fromCharCode(0x97),
                3138: String.fromCharCode(0xDE) + String.fromCharCode(0xF8) + String.fromCharCode(0x53),
                3142: String.fromCharCode(0xDE) + String.fromCharCode(0xE8),
                3143: String.fromCharCode(0xDE) + String.fromCharCode(0xE2),
                3144: String.fromCharCode(0xDE) + String.fromCharCode(0xE8) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0xDE) + String.fromCharCode(0xA4),
                3147: String.fromCharCode(0xDE) + String.fromCharCode(0xCB),
                3148: String.fromCharCode(0xDE) + String.fromCharCode(0x85),
                3149: String.fromCharCode(0xDE) + String.fromCharCode(0xD9)
            }
        },
        3125: {
            base: String.fromCharCode(0x65),
            symbols: {
                3134: String.fromCharCode(0x79) + String.fromCharCode(0x90),
                3135: String.fromCharCode(0x24),
                3136: String.fromCharCode(0x4D),
                3137: String.fromCharCode(0x65) + String.fromCharCode(0xDA),
                3138: String.fromCharCode(0x65) + String.fromCharCode(0xDA),
                3142: String.fromCharCode(0x79) + String.fromCharCode(0xEE),
                3143: String.fromCharCode(0x79) + String.fromCharCode(0xFB),
                3144: String.fromCharCode(0x79) + String.fromCharCode(0xEE) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0x79) + String.fromCharCode(0x3D),
                3147: String.fromCharCode(0x79) + String.fromCharCode(0xC3),
                3148: String.fromCharCode(0x79) + String.fromCharCode(0xEA),
                3149: String.fromCharCode(0x79) + String.fromCharCode(0x8E)
            }
        },
        3126: {
            base: String.fromCharCode(0x58) + String.fromCharCode(0xF8),
            symbols: {
                3134: String.fromCharCode(0x58) + String.fromCharCode(0xE6),
                3135: String.fromCharCode(0xA5),
                3136: String.fromCharCode(0x6F),
                3137: String.fromCharCode(0x58) + String.fromCharCode(0xF8) + String.fromCharCode(0x97),
                3138: String.fromCharCode(0x58) + String.fromCharCode(0xF8) + String.fromCharCode(0x53),
                3142: String.fromCharCode(0x58) + String.fromCharCode(0xE8),
                3143: String.fromCharCode(0x58) + String.fromCharCode(0xE2),
                3144: String.fromCharCode(0x58) + String.fromCharCode(0xE8) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0x58) + String.fromCharCode(0xA4),
                3147: String.fromCharCode(0x58) + String.fromCharCode(0xCB),
                3148: String.fromCharCode(0x58) + String.fromCharCode(0x85),
                3149: String.fromCharCode(0x58) + String.fromCharCode(0xD9)
            }
        },
        3127: {
            base: String.fromCharCode(0x77) + String.fromCharCode(0x9F),
            symbols: {
                3134: String.fromCharCode(0x63) + String.fromCharCode(0xCD),
                3135: String.fromCharCode(0x77) + String.fromCharCode(0xBE),
                3136: String.fromCharCode(0x77) + String.fromCharCode(0xD3),
                3137: String.fromCharCode(0x77) + String.fromCharCode(0x9F) + String.fromCharCode(0xA7),
                3138: String.fromCharCode(0x77) + String.fromCharCode(0x9F) + String.fromCharCode(0x4F),
                3142: String.fromCharCode(0x99) + String.fromCharCode(0x77),
                3143: String.fromCharCode(0x9D) + String.fromCharCode(0x77),
                3144: String.fromCharCode(0x99) + String.fromCharCode(0x77) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0x63) + String.fromCharCode(0xF5),
                3147: String.fromCharCode(0x63) + String.fromCharCode(0xFE),
                3148: String.fromCharCode(0x63) + String.fromCharCode(0xE5),
                3149: String.fromCharCode(0x77) + String.fromCharCode(0x74)
            }
        },
        3128: {
            base: String.fromCharCode(0x64) + String.fromCharCode(0x9F),
            symbols: {
                3134: String.fromCharCode(0x6B) + String.fromCharCode(0xCD),
                3135: String.fromCharCode(0x64) + String.fromCharCode(0xBE),
                3136: String.fromCharCode(0x64) + String.fromCharCode(0xD3),
                3137: String.fromCharCode(0x64) + String.fromCharCode(0x9F) + String.fromCharCode(0x54),
                3138: String.fromCharCode(0x64) + String.fromCharCode(0x9F) + String.fromCharCode(0xD6),
                3142: String.fromCharCode(0x99) + String.fromCharCode(0x64),
                3143: String.fromCharCode(0x9D) + String.fromCharCode(0x64),
                3144: String.fromCharCode(0x99) + String.fromCharCode(0x64) + String.fromCharCode(0xD5),
                3146: String.fromCharCode(0x6B) + String.fromCharCode(0xF5),
                3147: String.fromCharCode(0x6B) + String.fromCharCode(0xFE),
                3148: String.fromCharCode(0x6B) + String.fromCharCode(0xE5),
                3149: String.fromCharCode(0x64) + String.fromCharCode(0x74)
            }
        },
        3129: {
            base: String.fromCharCode(0x56) + String.fromCharCode(0x9F) + String.fromCharCode(0xB2),
            symbols: {
                3134: String.fromCharCode(0x56) + String.fromCharCode(0x9F) + String.fromCharCode(0xE4),
                3135: String.fromCharCode(0x56) + String.fromCharCode(0xBE) + String.fromCharCode(0xB2),
                3136: String.fromCharCode(0x56) + String.fromCharCode(0xD3) + String.fromCharCode(0xB2),
                3137: String.fromCharCode(0x56) + String.fromCharCode(0x9F) + String.fromCharCode(0x51),
                3138: String.fromCharCode(0x56) + String.fromCharCode(0x9F) + String.fromCharCode(0x41),
                3142: String.fromCharCode(0x99) + String.fromCharCode(0x56) + String.fromCharCode(0xB2),
                3143: String.fromCharCode(0x9D) + String.fromCharCode(0x56) + String.fromCharCode(0xB2),
                3144: String.fromCharCode(0x99) + String.fromCharCode(0x56) + String.fromCharCode(0xD5) + String.fromCharCode(0xB2),
                3146: String.fromCharCode(0x56) + String.fromCharCode(0x9F) + String.fromCharCode(0xB2) + String.fromCharCode(0x3D),
                3147: String.fromCharCode(0x56) + String.fromCharCode(0x9F) + String.fromCharCode(0xB2) + String.fromCharCode(0xC3),
                3148: String.fromCharCode(0x56) + String.fromCharCode(0x9F) + String.fromCharCode(0xB2) + String.fromCharCode(0x85),
                3149: String.fromCharCode(0x56) + String.fromCharCode(0x74) + String.fromCharCode(0xB2)
            }
        }
    }
    // Anu 7 legacy bytes are represented in Unicode's Private Use Area (U+F000 + byte).
    // Keep ordinary Latin input as Unicode; encode only mapped legacy output and word spaces.
    function toAnuPua(value) {
        return Array.from(value, ch => {
            const code = ch.charCodeAt(0);
            return code >= 0x20 && code <= 0xFF ? String.fromCharCode(0xF000 + code) : ch;
        }).join('');
    }

    window[prefix + '_perform_main_conversion'] = function() {
        outputEditor.value = "";
        var modified_substring = inputEditor.value;
        var processed_text = "";
        for (var i = 0; i < modified_substring.length; i++) {
            var charCode = modified_substring.charCodeAt(i);
            if (charCode < 3073 || charCode > 3183) {
                outputEditor.value += charCode === 0x20 ? String.fromCharCode(0xF020) : String.fromCharCode(charCode);
                continue
            }
            switch (charCode) {
                case 0x20:
                    outputEditor.value += String.fromCharCode(0xF020);
                    continue;
                case 0xa:
                    outputEditor.value += String.fromCharCode(0xa);
                    continue
            }
            var foundVowel = !1;
            for (var j = 3074; j <= 3092; j++) {
                if (!!vowels[j] && charCode === j) {
                    outputEditor.value += toAnuPua(vowels[j]);
                    foundVowel = !0;
                    break
                }
            }
            if (foundVowel) continue;
            let totalLetter = "";
            if (charCode >= 3093 && charCode <= 3129) {
                for (var x = 3093; x <= 3129; x++) {
                    if (!!consonants[x] && charCode === x) {
                        if (modified_substring.charCodeAt(i + 1) == 3149) {
                            let extensionNumber = modified_substring.charCodeAt(i + 2);
                            if (!!modified_substring.charCodeAt(i + 3) && modified_substring.charCodeAt(i + 3) >= 3134 && modified_substring.charCodeAt(i + 1) <= 3150) {
                                for (var y = 3134; y <= 3150; y++) {
                                    if (modified_substring.charCodeAt(i + 3) === y) {
                                        totalLetter = consonants[x].symbols[y] + extensions[extensionNumber];
                                        if (extensionNumber === 3120) {
                                            totalLetter = extensions[extensionNumber] + consonants[x].symbols[y]
                                        }
                                        i = i + 3
                                    }
                                }
                            } else if (!modified_substring.charCodeAt(i + 2) || modified_substring.charCodeAt(i + 2) < 3093 || modified_substring.charCodeAt(i + 2) > 3129) {
                                totalLetter = consonants[x].symbols[3149];
                                if (extensionNumber === 3120) {
                                    totalLetter = extensions[extensionNumber] + consonants[x].base
                                }
                                i = i + 1
                            } else {
                                totalLetter = consonants[x].base + extensions[extensionNumber];
                                if (extensionNumber === 3120) {
                                    totalLetter = extensions[extensionNumber] + consonants[x].base
                                }
                                i = i + 2
                            }
                        } else {
                            if (!!modified_substring.charCodeAt(i + 1) && modified_substring.charCodeAt(i + 1) >= 3134 && modified_substring.charCodeAt(i + 1) <= 3150) {
                                for (var y = 3134; y <= 3150; y++) {
                                    if (modified_substring.charCodeAt(i + 1) === y) {
                                        totalLetter = consonants[x].symbols[y];
                                        i = i + 1
                                    }
                                }
                            } else if (!totalLetter) {
                                totalLetter = consonants[x].base
                            }
                        }
                        break
                    }
                }
            }
            outputEditor.value += toAnuPua(totalLetter);
            processed_text = outputEditor.value
        }
        outputEditor.style.fontFamily = "'Anu_Telugu_Font', 'Arial Unicode MS', sans-serif";
        showNotification('Conversion complete!')
    }

    function buildReverseMap() {
        const pairs = [];
        const add = (legacy, unicode) => { if (legacy) pairs.push([legacy, String.fromCharCode(unicode)]); };
        Object.keys(vowels).forEach(k => add(vowels[k], Number(k)));
        Object.keys(extensions).forEach(k => add(extensions[k], Number(k)));
        Object.keys(consonants).forEach(k => {
            const c = consonants[k];
            add(c.base, Number(k));
            Object.keys(c.symbols || {}).forEach(v => add(c.symbols[v], Number(k) + String.fromCharCode(Number(v))));
        });
        pairs.sort((a,b) => b[0].length-a[0].length);
        const unique = new Map();
        pairs.forEach(([legacy,unicode]) => { if (!unique.has(legacy)) unique.set(legacy,unicode); });
        return Array.from(unique.entries()).sort((a,b)=>b[0].length-a[0].length);
    }
    const anuReversePairs = buildReverseMap();
    window.UC_perform_reverse_conversion = function() {
        const source = Array.from(inputEditor.value, ch => {
            const code = ch.charCodeAt(0);
            return code >= 0xF000 && code <= 0xF0FF ? String.fromCharCode(code - 0xF000) : ch;
        }).join('');
        let result = '';
        for (let i=0; i<source.length;) {
            let match = null;
            for (const pair of anuReversePairs) {
                if (source.startsWith(pair[0], i)) { match = pair; break; }
            }
            if (match) { result += match[1]; i += match[0].length; }
            else { result += source[i]; i++; }
        }
        outputEditor.value = result;
        outputEditor.style.fontFamily = "Arial, 'Noto Sans Telugu', sans-serif";
        showNotification('Unicode conversion complete!');
    };

})()