import re
import logging

def generate_mindmap_data(summary_text):
    """Generate mind map data structure from summary with improved hierarchy and robust fallback for short/edge-case summaries."""
    logging.debug(f"Received summary_text for mindmap: {repr(summary_text)}")
    if not summary_text or not isinstance(summary_text, str):
        return {"name": "Summary", "children": []}

    try:
        # Split into sentences (fallback: treat all as one if no period)
        sentences = [s.strip() for s in summary_text.split('.') if s.strip()]
        if not sentences:
            sentences = [summary_text.strip()]

        # Extract main topic from first sentence
        main_topic = re.sub(r'[^a-zA-Z0-9\s]', '', sentences[0])
        main_topic = main_topic[:50] + "..." if len(main_topic) > 50 else main_topic

        mindmap_data = {
            "name": main_topic or "Summary",
            "children": []
        }

        # Always add at least one child node if any text is present
        if len(sentences) == 1:
            # Use keywords or fallback to first few words
            words = [w.lower() for w in re.findall(r'\b\w{4,}\b', sentences[0])]
            keywords = words[:3] if words else [sentences[0][:20] + ("..." if len(sentences[0]) > 20 else "")]
            mindmap_data["children"].append({
                "name": " ".join(keywords),
                "value": len(sentences[0].split()),
                "children": [{
                    "name": sentences[0][:100] + "..." if len(sentences[0]) > 100 else sentences[0],
                    "value": len(sentences[0].split())
                }]
            })
        else:
            # Process up to 5 main points
            for i, sentence in enumerate(sentences[1:6], 1):
                words = [w.lower() for w in re.findall(r'\b\w{4,}\b', sentence)
                         if w.lower() not in ['that', 'this', 'with', 'which', 'have']]
                if words:
                    word_counts = {}
                    for word in words:
                        word_counts[word] = word_counts.get(word, 0) + 1
                    keywords = sorted(word_counts.items(), key=lambda x: x[1], reverse=True)[:3]
                    keywords = [k[0] for k in keywords]
                else:
                    keywords = [f"Point {i}"]
                mindmap_data["children"].append({
                    "name": " ".join(keywords),
                    "value": len(sentence.split()),
                    "children": [{
                        "name": sentence[:100] + "..." if len(sentence) > 100 else sentence,
                        "value": len(sentence.split())
                    }]
                })
        logging.debug(f"Generated mindmap_data: {mindmap_data}")
        return mindmap_data

    except Exception as e:
        logging.error(f"Mindmap generation error: {e}")
        return {"error": f"Mindmap generation error: {str(e)}", "name": "Summary", "children": []}
