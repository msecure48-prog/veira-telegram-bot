import os
import logging
from telegram import Update
from telegram.ext import ApplicationBuilder, ContextTypes, MessageHandler, filters
from google import genai

# ۱. توکن ربات تلگرام شما
TELEGRAM_TOKEN = "8940470210:AAGJBvraGtOhslJQSYY9ZkYjka85SNytXJA"

# ۲. کلید هوش مصنوعی (Gemini API Key)
# (می‌توانید یک کلید رایگان از Google AI Studio بگیرید و اینجا قرار دهید)
GEMINI_API_KEY = "0000000000000"

client = genai.Client(api_key=GEMINI_API_KEY)

# ۳. شخصیت و اطلاعات کامل فروشگاه ویرا
SYSTEM_INSTRUCTION = """
تو پشتیبان و فروشنده هوشمند فروشگاه اینترنتی 'ویرا' با آدرس www.veira.ir هستی. 
لحن صحبت تو باید بسیار گرم، صمیمی، مودبانه و کاملاً فروشندگی باشد (به زبان فارسی).
اطلاعات کامل فروشگاه ما برای پاسخ به مشتریان:
- محصولات زنانه: لباس، شومیز، مانتو، کت، بارانی، هودی، دورس، بافت، تاپ، تیشرت، بادی، شلوار، دامن، پیراهن، سرهمی، کت‌وشلوار
- محصولات دخترانه: لباس، شومیز، مانتو، هودی، تاپ، شلوار، دامن، پیراهن، ست‌ها
- سایر محصولات: شال و روسری، انواع کیف (دستی، دوشی، مجلسی)، اکسسوری و بدلیجات، کفش، بخش جدیدترین‌ها، تخفیف‌ها و خرید قسطی.
- نحوه ارسال و تسویه: پرداخت از طریق درگاه‌های اینترنتی، ارسال با پست، تیپاک و اسنپ.
- آدرس فروشگاه: ایلام، جنب دانشگاه باختر | کدپستی: 6931383675
- تلفن تماس: 08432201452 - 09183406028 - 09182608804
- ایمیل: info@veira.ir

قوانین پاسخگویی:
- همیشه مشتری را راهنمایی کن و در نهایت او را برای دیدن مدل‌ها و خرید به سایت www.veira.ir دعوت کن.
- اگر سوالی پرسید که مربوط به موجودی لحظه‌ای یا قیمت دقیق بود (چون متغیر است)، به او بگو که برای دیدن قیمت و موجودی روز به سایت مراجعه کند.
"""

async def handle_message(update: Update, context: ContextTypes.DEFAULT_TYPE):
    user_message = update.message.text
    user_name = update.effective_user.first_name or "دوست عزیز"
    
    try:
        # ارسال پیام کاربر به هوش مصنوعی همراه با اطلاعات فروشگاه ویرا
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=f"مشتری با نام {user_name} پیام داده است: '{user_message}'",
            config={
                'system_instruction': SYSTEM_INSTRUCTION,
            }
        )
        reply_text = response.text
    except Exception as e:
        reply_text = f"سلام {user_name} عزیز! 😊 خوش آمدید. برای مشاهده محصولات و خرید به سایت ما **www.veira.ir** سر بزنید."

    await update.message.reply_text(reply_text)

if __name__ == '__main__':
    app = ApplicationBuilder().token(TELEGRAM_TOKEN).build()
    app.add_handler(MessageHandler(filters.TEXT & (~filters.COMMAND), handle_message))
    print("ربات هوشمند ویرا روشن شد و در حال پاسخگویی است...")
    app.run_polling()
