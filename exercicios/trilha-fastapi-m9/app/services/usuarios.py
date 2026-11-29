"""Usuários de mentira, como viriam de um banco. Repare no campo senha_hash."""

_usuarios: dict[int, dict] = {
    1: {
        "id": 1,
        "nome": "Ana Souza",
        "email": "ana@exemplo.com",
        "senha_hash": "$argon2id$v=19$m=65536,t=3,p=4$c2FsdA$aGFzaA",
        "is_admin": False,
    },
    2: {
        "id": 2,
        "nome": "Bia Lima",
        "email": "bia@exemplo.com",
        "senha_hash": "$argon2id$v=19$m=65536,t=3,p=4$b3V0cm8$b3V0cm8",
        "is_admin": True,
    },
}


def buscar(id: int) -> dict | None:
    return _usuarios.get(id)
