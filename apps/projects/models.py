import re

from django.db import models
from django.urls import reverse
from django.utils.text import slugify

# First match wins. Titles that match nothing get the abstract knot.
PROJECT_SHAPES = (
    ("tower", ("hotel", "booking", "property", "real estate")),
    ("chart", ("finance", "expense", "budget", "stock", "sales")),
    ("envelope", ("spam", "email", "mail")),
    ("code", ("interpreter", "compiler", "programming")),
    ("cipher", ("cipher", "crypt")),
    ("digit", ("digit", "handwrit", "hand-writ", "mnist")),
    ("voice", ("jarvis", "assistant", "voice", "speech")),
    ("graph", ("recommend", "network", "social")),
    ("news", ("news", "article")),
)


class Category(models.Model):
    name = models.CharField(max_length=100)
    slug = models.SlugField(unique=True, blank=True)
    color = models.CharField(max_length=7, default="#00ffff")
    description = models.TextField(blank=True)
    icon = models.CharField(max_length=100, blank=True)
    
    def __str__(self):
        return self.name
    
    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)
    
    class Meta:
        verbose_name_plural = "Categories"
        ordering = ['name']

class Technology(models.Model):
    name = models.CharField(max_length=50)
    icon = models.CharField(max_length=100, blank=True)
    color = models.CharField(max_length=7, default="#ffffff")
    
    def __str__(self):
        return self.name
    
    class Meta:
        verbose_name_plural = "Technologies"
        ordering = ['name']

class Project(models.Model):
    title = models.CharField(max_length=200)
    slug = models.SlugField(unique=True, blank=True)
    description = models.TextField()
    short_description = models.CharField(max_length=300)
    
    # Allows database to store NULL and Django Admin to accept empty inputs
    image = models.ImageField(upload_to='projects/', null=True, blank=True)
    
    # Added max_length for longer modern URLs
    github_url = models.URLField(max_length=500, null=True, blank=True)
    live_url = models.URLField(max_length=500, null=True, blank=True)
    demo_url = models.URLField(max_length=500, null=True, blank=True)
    
    technologies = models.ManyToManyField('Technology')
    category = models.ForeignKey('Category', on_delete=models.CASCADE)
    
    featured = models.BooleanField(default=False)
    is_ai_project = models.BooleanField(default=True)
    
    complexity_level = models.CharField(
        max_length=20, 
        choices=[
            ('beginner', 'Beginner'),
            ('intermediate', 'Intermediate'),
            ('advanced', 'Advanced'),
            ('expert', 'Expert'),
        ], 
        default='intermediate'
    )
    
    created_date = models.DateTimeField(auto_now_add=True)
    updated_date = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return self.title
    
    @property
    def display_title(self):
        """A readable name for titles saved in repository style, e.g. "spam-detection"."""
        if " " in self.title or not re.search(r"[-_]", self.title):
            return self.title
        words = " ".join(re.split(r"[-_]+", self.title.strip("-_")))
        # Keep the common compound together.
        words = re.sub(r"\bhand written\b", "handwritten", words, flags=re.IGNORECASE)
        return words[:1].upper() + words[1:]

    @property
    def shape(self):
        """The particle object that stands for this project in static/js/signal.js."""
        title = self.title.lower()
        return next((shape for shape, words in PROJECT_SHAPES if any(word in title for word in words)), "knot")

    def get_absolute_url(self):
        return reverse('project_detail', kwargs={'slug': self.slug})
    
    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.title)
        super().save(*args, **kwargs)
    
    class Meta:
        ordering = ['-created_date']
