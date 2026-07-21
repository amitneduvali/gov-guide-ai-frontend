from services.ai_provider import ask_gemini

def main():
    response = ask_gemini("Explain PM Kisan scheme in simple words")
    if response:
        print(response)
    else:
        print("No response from AI provider")

if __name__ == '__main__':
    main()
