from django.contrib import admin
from .models import Subject, Module, Link, Document, Resource

admin.site.register(Subject)
admin.site.register(Module)
admin.site.register(Link)
admin.site.register(Document)
admin.site.register(Resource)