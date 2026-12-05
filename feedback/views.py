from django.shortcuts import render, redirect
from .forms import FeedbackForm
from .models import Feedback
import hashlib

# Common SEO spam phrases
SEO_SPAM_PHRASES = [
    "seo",
    "search engine optimisation",
    "search engine optimization",
    "increase traffic",
    "google ranking",
    "backlinks",
    "guest post",
    "guest posting",
    "digital marketing",
    "marketing agency",
    "website optimisation",
    "website optimization",
]

def feedback_view(request):
    if request.method == "POST":
        form = FeedbackForm(request.POST)
        if form.is_valid():
            
            # Honeypot check
            if form.cleaned_data.get("website"):
                return render(request, "feedback/submitted.html")

            feedback = form.save(commit=False)
            message = feedback.message.lower()

            # Spam message check
            if any(term in message for term in SEO_SPAM_PHRASES):
                return render(request, "feedback/submitted.html")

            # Add metadata
            ip = request.META.get("REMOTE_ADDR", "")
            feedback.ip_hash = hashlib.sha256(ip.encode()).hexdigest() if ip else ""
            feedback.user_agent = request.META.get("HTTP_USER_AGENT", "")

            feedback.save()

            return render(request, "feedback/submitted.html")

    else:
        form = FeedbackForm()

    return render(request, "feedback/feedback.html", {"form": form})
