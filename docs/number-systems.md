# Binary, Decimal, and Hexadecimal Number Systems in Networking

Understanding positional number systems is the single most vital mathematical skill in computer networking. This lesson covers **Binary (Base-2)**, **Decimal (Base-10)**, and **Hexadecimal (Base-16)** conversions, aligning with **USTP IT222 Module 05** and **CCNA 200-301 Domain 1.0**.

---

## 1. Why Number Systems Matter in Networking

Computers and networking hardware operate exclusively on digital electronic logic gates that recognize two voltage states: high (representing `1`) and low (representing `0`).

- **Binary (Base-2):** Used internally by all routers, switches, and network cards for IP addressing, subnet masking, and bitwise logic.
- **Decimal (Base-10):** Used by humans to read and configure 32-bit IPv4 addresses in dotted-decimal format (e.g., `192.168.1.1`).
- **Hexadecimal (Base-16):** Used for human readability of long binary strings, such as 48-bit MAC addresses (`00:1A:2B:3C:4D:5E`) and 128-bit IPv6 addresses (`2001:0db8:85a3::8a2e:0370:7334`).

---

## 2. The 8-Bit Binary Byte and Positional Weights

An IPv4 address consists of 32 bits arranged into four 8-bit groups called **octets** (or bytes). Each bit position within an octet carries a fixed positional weight based on powers of 2 ($2^7$ down to $2^0$):

| Exponent | $2^7$ | $2^6$ | $2^5$ | $2^4$ | $2^3$ | $2^2$ | $2^1$ | $2^0$ |
|---|---|---|---|---|---|---|---|---|
| **Decimal Value** | **128** | **64** | **32** | **16** | **8** | **4** | **2** | **1** |

The maximum decimal value of an 8-bit byte occurs when all bits are `1`:
$$128 + 64 + 32 + 16 + 8 + 4 + 2 + 1 = 255$$
The minimum value occurs when all bits are `0`, giving a decimal value of `0`. Therefore, an octet in an IPv4 address can only range between `0` and `255`.

---

## 3. Decimal to Binary Conversion: The Subtraction Method

To convert a decimal number ($N$) between 0 and 255 into an 8-bit binary string:
1. Compare $N$ against the positional weights starting from 128 down to 1.
2. If $N \ge 	ext{weight}$, record a `1` in that bit position, and subtract the weight from $N$.
3. If $N < 	ext{weight}$, record a `0` in that bit position, and proceed to the next weight.

### Worked Example: Convert Decimal `172` to Binary
1. $172 \ge 128$: Record **1**. Remainder: $172 - 128 = 44$.
2. $44 < 64$: Record **0**. Remainder: $44$.
3. $44 \ge 32$: Record **1**. Remainder: $44 - 32 = 12$.
4. $12 < 16$: Record **0**. Remainder: $12$.
5. $12 \ge 8$: Record **1**. Remainder: $12 - 8 = 4$.
6. $4 \ge 4$: Record **1**. Remainder: $4 - 4 = 0$.
7. $0 < 2$: Record **0**.
8. $0 < 1$: Record **0**.

Result: `172` in decimal is **`10101100`** in binary.

### Worked Example: Convert Binary `11000000` to Decimal
Sum the weights corresponding to each `1`:
$$	ext{Bit 7 (128)} 	imes 1 + 	ext{Bit 6 (64)} 	imes 1 + 0 + 0 + 0 + 0 + 0 + 0 = 128 + 64 = \mathbf{192}$$

---

## 4. Hexadecimal Number System (Base-16)

Hexadecimal uses 16 unique symbols: the digits `0` through `9`, followed by the letters `A` through `F` representing decimal values 10 through 15:

| Decimal | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Hex** | **0** | **1** | **2** | **3** | **4** | **5** | **6** | **7** | **8** | **9** | **A** | **B** | **C** | **D** | **E** | **F** |
| **Binary** | 0000 | 0001 | 0010 | 0011 | 0100 | 0101 | 0110 | 0111 | 1000 | 1001 | 1010 | 1011 | 1100 | 1101 | 1110 | 1111 |

### The 4-Bit Nibble Rule
One hexadecimal digit represents exactly **4 binary bits** (one nibble). An 8-bit byte is represented by exactly **two hexadecimal digits**.

### Worked Example: Convert Hex `2F` to Binary and Decimal
1. Hex digit `2` = `0010` in 4-bit binary.
2. Hex digit `F` = `1111` in 4-bit binary.
3. Binary result: `00101111`.
4. Decimal conversion: $32 + 8 + 4 + 2 + 1 = \mathbf{47}$.
   Alternatively: $(2 	imes 16^1) + (15 	imes 16^0) = 32 + 15 = \mathbf{47}$.

### Worked Example: Convert Binary `10111110` to Hexadecimal
1. Split into two 4-bit nibbles: `1011` and `1110`.
2. `1011` = $8 + 2 + 1 = 11$, which is hex **`B`**.
3. `1110` = $8 + 4 + 2 = 14$, which is hex **`E`**.
4. Result: **`BE`** (or `0xBE`).

---

## 5. Practical Networking Applications

- **IPv4 Addressing:** Converting `192.168.10.1` to binary (`11000000.10101000.00001010.00000001`) is essential for calculating subnet masks and network prefixes.
- **MAC Addresses:** A 48-bit MAC address like `00-14-22-01-23-45` consists of 12 hex digits (6 bytes). The first 3 bytes (24 bits) identify the vendor (Organizationally Unique Identifier - OUI).
- **IPv6 Addresses:** An IPv6 address consists of 32 hexadecimal characters grouped into 8 hextets of 4 hex digits each (128 bits total).

---

## 6. Hands-on Exploration in Packet Tracer

Apply these mathematical conversions to live network devices:
- Practice IP configuration and interface verification in [PTL-0002: Router Interface Configuration](../labs/ip-addressing/router-interface-configuration/README.md).
- Inspect physical MAC addresses and hexadecimal table entries in [PTL-0016: MAC Learning and ARP](../labs/network-fundamentals/mac-learning-and-arp/README.md).

---

## 7. Knowledge Check

### Question 1
What is the binary representation of the decimal number `200`?
- A) `11001000`
- B) `11000100`
- C) `10101000`
- D) `11010000`

**Answer:** A  
**Explanation:** Using positional weights ($128, 64, 32, 16, 8, 4, 2, 1$): $200 - 128 = 72$; $72 - 64 = 8$; $8 - 8 = 0$. Bits at positions 128, 64, and 8 are set to `1`. This yields `11001000`.

### Question 2
How many binary bits are represented by a single hexadecimal digit?
- A) 2 bits
- B) 4 bits
- C) 8 bits
- D) 16 bits

**Answer:** B  
**Explanation:** Hexadecimal is Base-16 ($2^4 = 16$). Therefore, each individual hexadecimal character ($0$ through $F$) corresponds to exactly 4 binary bits (one nibble).

### Question 3
What is the decimal equivalent of the hexadecimal value `C4`?
- A) 180
- B) 196
- C) 204
- D) 212

**Answer:** B  
**Explanation:** In Base-16, `C` represents decimal 12. Calculating positional values: $(12 	imes 16^1) + (4 	imes 16^0) = 192 + 4 = 196$. Alternatively, convert to binary (`11000100`): $128 + 64 + 4 = 196$.

### Question 4
An IPv4 subnet mask has an octet value of `240` in decimal. What is this value in binary?
- A) `11110000`
- B) `11111000`
- C) `11100000`
- D) `11111100`

**Answer:** A  
**Explanation:** Summing binary positional weights: $128 + 64 + 32 + 16 = 240$. The first four bits are `1` and the remaining four bits are `0`, resulting in `11110000`.

### Question 5
Why are MAC addresses written in hexadecimal notation rather than pure binary or decimal notation?
- A) Hexadecimal encrypts the address so unauthorized users cannot intercept it.
- B) A 48-bit binary address requires 48 zeros and ones, whereas hexadecimal compresses it into an easily readable 12-character format.
- C) Modern routers cannot process binary numbers.
- D) Hexadecimal prevents duplicate IP address conflicts on a LAN.

**Answer:** B  
**Explanation:** A 48-bit MAC address written in binary (`000000000001010000100010...`) is cumbersome and error-prone for engineers. Hexadecimal groups each 4 bits into a single character, compressing 48 bits into 12 characters (e.g., `00:14:22:01:23:45`).

---

## 8. Official References

- IETF RFC 791: [Internet Protocol Addressing Specification](https://datatracker.ietf.org/doc/html/rfc791)
- IEEE Standards: [Guidelines for Use of EUI-48 and EUI-64 Identifiers](https://standards.ieee.org/products-programs/regauth/)
- Cisco Learning Network: [IP Addressing and Subnetting Math Essentials](https://learningnetwork.cisco.com/)
