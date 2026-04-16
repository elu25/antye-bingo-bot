import urllib.request
import urllib.parse
import time
import os

# Amharic number words 1-75
amharic_numbers = {
    1: 'አንድ', 2: 'ሁለት', 3: 'ሶስት', 4: 'አራት', 5: 'አምስት',
    6: 'ስድስት', 7: 'ሰባት', 8: 'ስምንት', 9: 'ዘጠኝ', 10: 'አስር',
    11: 'አስራ አንድ', 12: 'አስራ ሁለት', 13: 'አስራ ሶስት', 14: 'አስራ አራት', 15: 'አስራ አምስት',
    16: 'አስራ ስድስት', 17: 'አስራ ሰባት', 18: 'አስራ ስምንት', 19: 'አስራ ዘጠኝ', 20: 'ሃያ',
    21: 'ሃያ አንድ', 22: 'ሃያ ሁለት', 23: 'ሃያ ሶስት', 24: 'ሃያ አራት', 25: 'ሃያ አምስት',
    26: 'ሃያ ስድስት', 27: 'ሃያ ሰባት', 28: 'ሃያ ስምንት', 29: 'ሃያ ዘጠኝ', 30: 'ሰላሳ',
    31: 'ሰላሳ አንድ', 32: 'ሰላሳ ሁለት', 33: 'ሰላሳ ሶስት', 34: 'ሰላሳ አራት', 35: 'ሰላሳ አምስት',
    36: 'ሰላሳ ስድስት', 37: 'ሰላሳ ሰባት', 38: 'ሰላሳ ስምንት', 39: 'ሰላሳ ዘጠኝ', 40: 'አርባ',
    41: 'አርባ አንድ', 42: 'አርባ ሁለት', 43: 'አርባ ሶስት', 44: 'አርባ አራት', 45: 'አርባ አምስት',
    46: 'አርባ ስድስት', 47: 'አርባ ሰባት', 48: 'አርባ ስምንት', 49: 'አርባ ዘጠኝ', 50: 'ሃምሳ',
    51: 'ሃምሳ አንድ', 52: 'ሃምሳ ሁለት', 53: 'ሃምሳ ሶስት', 54: 'ሃምሳ አራት', 55: 'ሃምሳ አምስት',
    56: 'ሃምሳ ስድስት', 57: 'ሃምሳ ሰባት', 58: 'ሃምሳ ስምንት', 59: 'ሃምሳ ዘጠኝ', 60: 'ስድሳ',
    61: 'ስድሳ አንድ', 62: 'ስድሳ ሁለት', 63: 'ስድሳ ሶስት', 64: 'ስድሳ አራት', 65: 'ስድሳ አምስት',
    66: 'ስድሳ ስድስት', 67: 'ስድሳ ሰባት', 68: 'ስድሳ ስምንት', 69: 'ስድሳ ዘጠኝ', 70: 'ሰባ',
    71: 'ሰባ አንድ', 72: 'ሰባ ሁለት', 73: 'ሰባ ሶስት', 74: 'ሰባ አራት', 75: 'ሰባ አምስት'
}

# Alternative: Use a free TTS API (VoiceRSS)
def download_voicerss(num, text):
    encoded_text = urllib.parse.quote(text)
    url = f"https://api.voicerss.org/?key=YOUR_API_KEY&hl=am-am&src={encoded_text}&f=44khz_16bit_stereo"
    # Note: VoiceRSS requires free API key from https://www.voicerss.org/
    return None

# Alternative 2: Use your browser's speech synthesis to create files manually
print("\n" + "="*50)
print("MANUAL METHOD - Recommended")
print("="*50)
print("""
Since automated downloads are limited, here's the MANUAL method:

1. Go to: https://www.texttomp3.online/
2. Select Amharic language
3. Type each Amharic number word
4. Download as MP3
5. Save to: C:\\Users\\Elijah\\Desktop\\win-bingo\\webapp\\sounds\\

Or use this free online tool:
https://ttsmp3.com/text-to-speech/Amharic/
""")

# Check existing files
print("\nExisting sound files:")
existing = 0
for i in range(1, 76):
    if os.path.exists(f"sounds/{i}.mp3"):
        existing += 1
        print(f"  ✓ sounds/{i}.mp3 exists")
    else:
        print(f"  ✗ sounds/{i}.mp3 missing")

print(f"\nTotal: {existing}/75 files downloaded")

if existing < 10:
    print("\n⚠️ Few files downloaded. Use manual method above.")
else:
    print("\n✅ Good! Most files downloaded.")