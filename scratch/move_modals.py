with open('menu.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Let's find the start of the main script block
script_marker = '<script>\n    // Fallback stub if GSAP CDN fails to load'
script_pos = content.find(script_marker)

if script_pos == -1:
    script_marker = '<script>\n    // Fallback'
    script_pos = content.find(script_marker)

if script_pos == -1:
    script_pos = content.find('<script>')

# Let's find the start of the auth overlay marker
overlay_start_marker = '<!-- ══ SIMULATED USER AUTH MODAL OVERLAY ══ -->'
overlay_start_pos = content.find(overlay_start_marker)

# Let's find the end of the qty overlay marker
# The qty-overlay ends at the closing tag </div> right before <!-- Auth Widget -->
overlay_end_marker = '  <!-- Auth Widget -->'
overlay_end_pos = content.find(overlay_end_marker)

if script_pos != -1 and overlay_start_pos != -1 and overlay_end_pos != -1:
    print(f"Found script_pos={script_pos}, overlay_start_pos={overlay_start_pos}, overlay_end_pos={overlay_end_pos}")
    
    # Extract the overlay HTML block
    overlay_html = content[overlay_start_pos:overlay_end_pos]
    
    # Remove the overlay HTML block from its original position
    content_clean = content[:overlay_start_pos] + content[overlay_end_pos:]
    
    # Re-calculate script_pos in the cleaned content
    script_pos_clean = content_clean.find(script_marker)
    
    # Insert the overlay HTML block right before the script block
    new_content = content_clean[:script_pos_clean] + overlay_html + "\n\n  " + content_clean[script_pos_clean:]
    
    with open('menu.html', 'w', encoding='utf-8') as f:
        f.write(new_content)
    print("Modals moved successfully before the script block.")
else:
    print("Could not find markers:", f"script_pos={script_pos}, overlay_start_pos={overlay_start_pos}, overlay_end_pos={overlay_end_pos}")
