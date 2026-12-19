from app.content.activity import _indonesian


def test_old_english_titles_are_reworded():
    assert _indonesian("Ayu sent their selection · 48 photos") == "Ayu mengirim pilihan · 48 foto"
    assert _indonesian("Ayu opened invoice INV-2026-044") == "Ayu membuka invoice INV-2026-044"
    assert _indonesian("Rina approved the album (v3)") == "Rina menyetujui album (v3)"
    assert _indonesian("New inquiry from Komang") == "Pesan baru dari Komang"
    assert _indonesian("Ayu membuka galeri") == "Ayu membuka galeri"
