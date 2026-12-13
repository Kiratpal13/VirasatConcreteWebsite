// Initialize mobile menu immediately if DOM is ready, otherwise wait
function initMobileMenu() {
    const mobileToggle = document.querySelector('.mobile-toggle');
    const mainNav = document.querySelector('.main-nav');
    
    if (!mobileToggle || !mainNav) {
        console.warn('Mobile toggle or main nav not found');
        return;
    }
    
    mobileToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        const isExpanded = mobileToggle.getAttribute('aria-expanded') === 'true';
        mobileToggle.setAttribute('aria-expanded', !isExpanded);
        mainNav.classList.toggle('active');
    });
    // Close menu when clicking a link
    document.querySelectorAll('.nav-list a').forEach(link => {
        link.addEventListener('click', () => {
            mainNav.classList.remove('active');
            mobileToggle.setAttribute('aria-expanded', 'false');
        });
    });
    
    // Close menu when clicking outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.site-header')) {
            mainNav.classList.remove('active');
            mobileToggle.setAttribute('aria-expanded', 'false');
        }
    });
}

// Run on DOMContentLoaded if not already loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        initMobileMenu();
    });
} else {
    initMobileMenu();
}

// --- 2. DROPDOWN (MOBILE) ---
const dropdowns = document.querySelectorAll('.dropdown');
dropdowns.forEach(dropdown => {
    const toggle = dropdown.querySelector('.dropdown-toggle') || dropdown.querySelector('.dropbtn') || dropdown.querySelector('a');
    if (!toggle) return;
    
    toggle.addEventListener('click', (e) => {
        if (window.innerWidth <= 768) { 
            e.preventDefault(); 
            // Close other dropdowns
            dropdowns.forEach(d => { if(d !== dropdown) d.querySelector('.dropdown-content').style.display = 'none'; });
            
            // Toggle current
            const content = dropdown.querySelector('.dropdown-content');
            if(content.style.display === 'block') {
                content.style.display = 'none';
            } else {
                content.style.display = 'block';
            }
        }
    });
});

// --- 3. FAQ ACCORDION ---
const accordions = document.querySelectorAll('.accordion-btn');
accordions.forEach(acc => {
    acc.addEventListener('click', function() {
        this.classList.toggle('active');
        const question = this.parentElement.classList.contains('faq-question') ? this.parentElement : this;
        if (question !== this) question.classList.toggle('active');
        const panel = question.nextElementSibling;
        const icon = this.querySelector('.icon');
        
        if (panel.style.maxHeight) {
            panel.style.maxHeight = null;
            this.setAttribute('aria-expanded', 'false');
            if(icon) icon.textContent = '+';
        } else {
            panel.style.maxHeight = panel.scrollHeight + "px";
            this.setAttribute('aria-expanded', 'true');
            if(icon) icon.textContent = '-';
        }
    });
});

// Ensure every phone link carries the tracking marker, including shared and sticky links.
document.querySelectorAll('a[href^="tel:"]').forEach(phoneLink => {
    phoneLink.dataset.track = 'phone-click';
});

// Form and phone conversion events; does not alter GTM's existing click/form contracts.
document.querySelectorAll('form#quote-form').forEach(form => {
    form.addEventListener('submit', () => {
        const source = form.querySelector('[name="page_source"]')?.value || 'Homepage';
        try { sessionStorage.setItem('vcLeadPageSource', source); } catch (error) {}
    });
});

document.addEventListener('click', event => {
    const phoneLink = event.target instanceof Element ? event.target.closest('a[href^="tel:"]') : null;
    if (!phoneLink) return;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: 'click_to_call' });
});

// Ensure FAQ questions use heading semantics on the FAQ and service pages.
{
    const questions = Array.from(document.querySelectorAll('main .accordion-btn'));
    const entities = [];
    questions.forEach(button => {
        let heading = button.parentElement;
        if (!heading.matches('h3.faq-question')) {
            heading = document.createElement('h3');
            heading.className = 'faq-question';
            button.parentNode.insertBefore(heading, button);
            heading.appendChild(button);
        }
        const answerPanel = heading.nextElementSibling;
        const questionCopy = button.cloneNode(true);
        questionCopy.querySelector('.icon')?.remove();
        const questionText = questionCopy.textContent.trim();
        const answerText = answerPanel?.classList.contains('accordion-panel') ? answerPanel.textContent.trim() : '';
        if (questionText && answerText) {
            entities.push({
                '@type': 'Question',
                name: questionText,
                acceptedAnswer: { '@type': 'Answer', text: answerText }
            });
        }
    });
    if (entities.length && document.querySelector('.service-offer')) {
        const schema = document.createElement('script');
        schema.type = 'application/ld+json';
        schema.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: entities });
        document.head.appendChild(schema);
    }
}

// Fire generate_lead only on the thank-you destination after Formspree redirects.
if (window.location.pathname.replace(/\/$/, '') === '/thank-you') {
    try {
        const source = sessionStorage.getItem('vcLeadPageSource');
        if (source) {
            window.dataLayer = window.dataLayer || [];
            window.dataLayer.push({ event: 'generate_lead', page_source: source });
            sessionStorage.removeItem('vcLeadPageSource');
        }
    } catch (error) {}
}

// --- 4. SCROLL ANIMATION ---
const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
        }
    });
});
document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));

// --- 5. LIGHTBOX (GALLERY POPUP) ---
document.addEventListener('DOMContentLoaded', () => {
    const lightbox = document.getElementById('myLightbox');
    const lightboxImg = document.getElementById('lightboxImg');
    const caption = document.getElementById('caption');
    const closeBtn = document.querySelector('.close-lightbox');
    const clickableItems = document.querySelectorAll(
        '.gallery-trigger, .gallery-grid img, .project-grid img, .gallery-item img, .project-tile img, .masonry-grid img'
    );
    const images = Array.from(clickableItems)
        .map((el) => (el.tagName === 'IMG' ? el : el.querySelector('img')))
        .filter(Boolean);
    let currentIndex = 0;

    if (lightbox && images.length > 0) {
        // Open lightbox when image is clicked
        clickableItems.forEach((el, index) => {
            el.addEventListener('click', (e) => {
                e.preventDefault();
                const img = el.tagName === 'IMG' ? el : el.querySelector('img');
                if (!img) return;
                lightbox.classList.add('show');
                lightboxImg.src = img.src;
                if (caption) caption.innerHTML = img.alt || "Project Image";
                currentIndex = images.indexOf(img);
                document.body.style.overflow = "hidden";
            });
        });

        // Close lightbox
        const closeLightbox = () => {
            lightbox.classList.remove('show');
            document.body.style.overflow = "auto";
        };
        
        if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
        
        lightbox.addEventListener('click', (e) => {
            if (e.target === lightbox) closeLightbox();
        });

        // Navigate images
        const changeImage = (direction) => {
            currentIndex += direction;
            if (currentIndex >= images.length) currentIndex = 0;
            else if (currentIndex < 0) currentIndex = images.length - 1;
            
            lightboxImg.src = images[currentIndex].src;
            if (caption) caption.innerHTML = images[currentIndex].alt || "Project Image";
        };

        const prevBtn = document.querySelector('.lightbox-prev');
        const nextBtn = document.querySelector('.lightbox-next');
        if (prevBtn) prevBtn.addEventListener('click', () => changeImage(-1));
        if (nextBtn) nextBtn.addEventListener('click', () => changeImage(1));

        // Backwards compatibility (in case older markup still calls changeImage)
        window.changeImage = changeImage;

        // Keyboard navigation
        document.addEventListener('keydown', (e) => {
            if (lightbox.classList.contains('show')) {
                if (e.key === "ArrowRight") changeImage(1);
                if (e.key === "ArrowLeft") changeImage(-1);
                if (e.key === "Escape") closeLightbox();
            }
        });
    }
});