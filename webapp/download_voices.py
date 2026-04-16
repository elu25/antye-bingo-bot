import urllib.request
import time
import os

# Amharic words for numbers 1-75
words = {
    1: 'አንድ', 2: 'ሁለት', 3: 'ሶስት', 4: 'አራት', 5: 'አምስት',
    6: 'ስድስት', 7: 'ሰባት', 8: 'ስምንት', 9: 'ዘጠኝ', 10: 'አስር',
    11: 'አስራ አንድ', 12: 'አስራ ሁለት', 13: 'አስራ ሶስት', 14: 'አስራ አራት', 15: 'አስራ አምስት',
    16: 'አስራ ስድስት', 17: 'አስራ ሰባት', 18: 'አስራ ስምንት', 19: 'አስራ ዘጠኝ', 20: 'ሃያ'
}

os.makedirs('sounds', exist_ok=True)

for num, word in words.items():
    url = f"https://translate.google.com/translate_tts?ie=UTF-8&tl=am&client=tw-ob&q={word}"
    filename = f"sounds/{num}.mp3"
    print(f"Downloading {num}: {word}")
    try:
        urllib.request.urlretrieve(url, filename)
        print(f"  Saved to {filename}")
        time.sleep(1)
    except Exception as e:
        print(f"  Failed: {e}")

print("\nDone! Check sounds folder")